const nodemailer = require('nodemailer');
const Product = require('../models/Product');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const { escapeRegex, escapeHtml } = require('../utils/sanitize');

function getTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("⚠️ Email service configuration missing (EMAIL_USER / EMAIL_PASS).");
    return null;
  }
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

function getClientUrl() {
  const rawOrigins = process.env.CLIENT_URL || 'http://localhost:5173';
  return rawOrigins.split(',')[0].trim().replace(/\/+$/, '');
}

/**
 * Finds curated product recommendations matching user search/browse history.
 * If search history is empty or yields few items, backfills with top in-stock heirlooms.
 */
async function findRecommendations(searchHistory = [], limit = 3) {
  try {
    const rawTokens = (Array.isArray(searchHistory) ? searchHistory : [searchHistory])
      .map(k => String(k || '').trim().toLowerCase())
      .filter(k => k.length >= 2);

    // Remove common stop words
    const stopWords = new Set(['the', 'and', 'for', 'with', 'item', 'best', 'new', 'jewellery', 'jewelry']);
    const tokens = Array.from(new Set(rawTokens.filter(t => !stopWords.has(t))));

    let matchedProducts = [];

    if (tokens.length > 0) {
      // Build search query across key product fields (escaped against ReDoS)
      const orClauses = tokens.slice(0, 10).flatMap(token => {
        const safeToken = escapeRegex(token.slice(0, 64));
        return [
          { name: { $regex: safeToken, $options: 'i' } },
          { category: { $regex: safeToken, $options: 'i' } },
          { subcategory: { $regex: safeToken, $options: 'i' } },
          { productCollection: { $regex: safeToken, $options: 'i' } },
          { description: { $regex: safeToken, $options: 'i' } },
        ];
      });

      matchedProducts = await Product.find({
        status: { $ne: 'Out of Stock' },
        $or: orClauses,
      })
        .sort({ isFavorite: -1, createdAt: -1 })
        .limit(limit)
        .lean();
    }

    // If we need more products to reach limit, backfill with featured or latest in-stock products
    if (matchedProducts.length < limit) {
      const existingIds = matchedProducts.map(p => p._id);
      const backfill = await Product.find({
        _id: { $nin: existingIds },
        status: { $ne: 'Out of Stock' },
      })
        .sort({ isFavorite: -1, createdAt: -1 })
        .limit(limit - matchedProducts.length)
        .lean();

      matchedProducts = [...matchedProducts, ...backfill];
    }

    const clientUrl = getClientUrl();

    // Format products for email template
    return matchedProducts.map(p => {
      let img = '';
      if (p.images && p.images.length > 0) {
        const first = p.images[0];
        img = first.medium || first.original || first.thumbnail || '';
      }

      // If image is relative (/uploads/...), prefix with public backend URL (supports Render RENDER_EXTERNAL_URL)
      if (img && !img.startsWith('http')) {
        const serverBase = process.env.SERVER_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5000';
        img = `${serverBase.replace(/\/+$/, '')}${img.startsWith('/') ? '' : '/'}${img}`;
      }

      return {
        id: String(p._id),
        name: p.name || 'Artisan Heirloom',
        category: p.category || 'Fine Jewellery',
        purity: p.purity || 'Hallmarked 916 Gold',
        weight: p.weight ? `${p.weight}g` : '',
        description: p.description ? p.description.slice(0, 95) + '...' : 'Handcrafted by master artisans in hallmarked 916 gold.',
        imageUrl: img,
        url: `${clientUrl}/products/${p._id}`,
      };
    });
  } catch (err) {
    console.error("Error finding recommendations for newsletter:", err.message);
    return [];
  }
}

/**
 * Builds high-end responsive HTML email for subscriber suggestions.
 */
function buildSuggestionEmailHtml({ name, products, searchKeywords = [] }) {
  const clientUrl = getClientUrl();
  const recipientGreeting = name ? `Dear ${escapeHtml(name)}` : 'Honoured Connoisseur';
  
  let interestLine = "Based on your exquisite taste and recent explorations";
  if (searchKeywords.length > 0) {
    const highlight = searchKeywords.slice(0, 3).map(k => `"${escapeHtml(k)}"`).join(', ');
    interestLine = `Based on your recent search for <strong style="color: #D4AF37;">${highlight}</strong>`;
  }

  const productCardsHtml = products.map(product => `
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 24px; background: #FFFFFF; border: 1px solid #EAE3D5; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(42, 10, 16, 0.04);">
      <tr>
        ${product.imageUrl ? `
        <td width="160" valign="middle" align="center" style="padding: 16px; background: #FAF7F2; text-align: center;">
          <a href="${escapeHtml(product.url)}" target="_blank" rel="noopener noreferrer" style="text-decoration: none;">
            <img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}" width="130" style="display: block; max-width: 130px; height: auto; border-radius: 4px; border: 1px solid #EAE3D5;" />
          </a>
        </td>` : ''}
        <td valign="middle" style="padding: 20px 24px;">
          <span style="display: inline-block; font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #C9A24B; font-weight: 700; margin-bottom: 6px;">
            ${escapeHtml(product.category)} • ${escapeHtml(product.purity)}
          </span>
          <h3 style="margin: 0 0 8px 0; font-size: 18px; line-height: 24px; color: #2A0A10; font-family: 'Georgia', serif;">
            ${escapeHtml(product.name)}
          </h3>
          <p style="margin: 0 0 16px 0; font-size: 13px; line-height: 20px; color: #665257;">
            ${escapeHtml(product.description)}
          </p>
          <a href="${escapeHtml(product.url)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 9px 20px; background: #2A0A10; color: #F3E9D8; text-decoration: none; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; font-weight: 600; border-radius: 4px; border: 1px solid #C9A24B;">
            View Masterpiece →
          </a>
        </td>
      </tr>
    </table>
  `).join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Curated Heirlooms for You | AJ Jewellers</title>
</head>
<body style="margin: 0; padding: 0; background-color: #140509; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #333333;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #140509; padding: 30px 15px;">
    <tr>
      <td align="center">
        <!-- Main Container -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="620" style="max-width: 620px; background-color: #FDFBF7; border: 1px solid #C9A24B; border-radius: 12px; overflow: hidden; box-shadow: 0 12px 40px rgba(0,0,0,0.45);">
          
          <!-- Header Banner -->
          <tr>
            <td align="center" style="background: linear-gradient(135deg, #2A0A10 0%, #1A050A 100%); padding: 35px 20px; border-bottom: 2px solid #C9A24B;">
              <span style="font-family: 'Georgia', serif; font-size: 26px; letter-spacing: 4px; color: #F3E9D8; font-weight: 400; text-transform: uppercase;">
                AJ JEWELLERS
              </span>
              <div style="width: 50px; height: 1px; background: #C9A24B; margin: 10px auto;"></div>
              <p style="margin: 0; font-size: 10px; letter-spacing: 2.5px; color: #D4AF37; text-transform: uppercase; font-weight: 600;">
                SINCE 1974 · HANDCRAFTED HEIRLOOMS
              </p>
            </td>
          </tr>

          <!-- Hero Headline -->
          <tr>
            <td style="padding: 35px 35px 20px 35px; text-align: center; background-color: #FDFBF7;">
              <span style="font-size: 11px; letter-spacing: 2.5px; text-transform: uppercase; color: #C9A24B; font-weight: 700; display: block; margin-bottom: 10px;">
                EXCLUSIVELY CURATED
              </span>
              <h1 style="margin: 0 0 14px 0; font-size: 26px; line-height: 34px; color: #2A0A10; font-family: 'Georgia', serif; font-weight: 400;">
                Look at this stunning creation, crafted to take your breath away.
              </h1>
              <p style="margin: 0 auto; max-width: 480px; font-size: 14px; line-height: 22px; color: #5A4449;">
                ${recipientGreeting}, ${interestLine}, our master jewellers selected these standout pieces for you.
              </p>
            </td>
          </tr>

          <!-- Recommended Product Cards -->
          <tr>
            <td style="padding: 10px 35px 25px 35px;">
              ${productCardsHtml}
            </td>
          </tr>

          <!-- Primary CTA Button -->
          <tr>
            <td align="center" style="padding: 10px 35px 35px 35px;">
              <a href="${clientUrl}/collections" target="_blank" style="display: inline-block; padding: 14px 34px; background: #C9A24B; color: #2A0A10; font-size: 13px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; text-decoration: none; border-radius: 50px; box-shadow: 0 4px 15px rgba(201, 162, 75, 0.35);">
                Explore Curated Collection →
              </a>
              <p style="margin: 16px 0 0 0; font-size: 12px; color: #8A7277;">
                100% BIS Hallmarked 916 Gold • Insured Doorstep Delivery • Lifetime Exchange
              </p>
            </td>
          </tr>

          <!-- Footer Section -->
          <tr>
            <td style="background-color: #2A0A10; padding: 25px 35px; text-align: center; border-top: 1px solid #4A1A24;">
              <p style="margin: 0 0 8px 0; font-size: 12px; color: #F3E9D8; letter-spacing: 1px;">
                AJ JEWELLERS BOUTIQUE CONCIERGE
              </p>
              <p style="margin: 0 0 12px 0; font-size: 11px; color: #C9A24B;">
                Call / WhatsApp: +91 98765 43210 &nbsp;•&nbsp; Mon – Sat 10:30 AM – 8:00 PM
              </p>
              <p style="margin: 0; font-size: 10px; color: #9A7C82; line-height: 16px;">
                You received this personal recommendation because you subscribed on ajjewellers.in.<br>
                Crafted with pride in India.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Dispatches a personalized suggestions email to subscriber based on their search history.
 */
async function sendPersonalizedNewsletter({ email, name = "", searchHistory = [] }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error("Subscriber email is required.");
  }

  // 1. Fetch matching recommendations
  const products = await findRecommendations(searchHistory, 3);
  if (!products || products.length === 0) {
    console.warn(`[Newsletter] No products found to suggest for ${cleanEmail}`);
    return { success: false, reason: "No products available for recommendations" };
  }

  // 2. Prepare Email Subject & HTML
  const subjectPrefix = searchKeywordsText(searchHistory);
  const subject = subjectPrefix 
    ? `✨ Look at this stunning piece for you | AJ Jewellers`
    : `✨ Look at this stunning creation curated for you | AJ Jewellers`;

  const htmlContent = buildSuggestionEmailHtml({
    name,
    products,
    searchKeywords: searchHistory,
  });

  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[Newsletter Simulation] Transporter not configured. Would send email to: ${cleanEmail}`);
    return {
      success: true,
      simulated: true,
      productsCount: products.length,
      products: products.map(p => ({ id: p.id, name: p.name })),
    };
  }

  const mailOptions = {
    from: `"AJ Jewellers" <${process.env.EMAIL_USER}>`,
    to: cleanEmail,
    subject,
    html: htmlContent,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`✉️ [Newsletter] Curated suggestion email dispatched to ${cleanEmail}: ${info.messageId}`);

    // Update subscriber record with timestamp & product IDs
    await NewsletterSubscriber.findOneAndUpdate(
      { email: cleanEmail },
      {
        $set: {
          lastEmailSentAt: new Date(),
          lastSuggestedProductIds: products.map(p => p.id),
        },
      }
    );

    return {
      success: true,
      messageId: info.messageId,
      productsCount: products.length,
      products: products.map(p => ({ id: p.id, name: p.name })),
    };
  } catch (sendErr) {
    console.error(`❌ [Newsletter] Failed to dispatch email to ${cleanEmail}:`, sendErr.message);
    return {
      success: false,
      error: sendErr.message,
    };
  }
}

function searchKeywordsText(history) {
  if (!Array.isArray(history) || history.length === 0) return '';
  return history.slice(0, 2).join(' & ');
}

module.exports = {
  findRecommendations,
  buildSuggestionEmailHtml,
  sendPersonalizedNewsletter,
};

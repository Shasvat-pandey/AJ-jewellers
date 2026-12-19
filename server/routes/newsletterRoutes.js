const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const User = require('../models/User');
const { optionalProtect, protect, admin } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { sendPersonalizedNewsletter } = require('../services/newsletterService');

// Rate limiter for newsletter subscription (max 10 requests per 15 min per IP)
const subscribeLimiter = process.env.NODE_ENV === 'production'
  ? rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 10,
      message: { success: false, message: 'Too many subscription requests. Please try again later.' }
    })
  : (req, res, next) => next();

// Validation schemas
const subscribeSchema = z.object({
  body: z.object({
    email: z.string().trim().email("Please provide a valid email address").toLowerCase(),
    name: z.string().trim().max(100).optional().default(""),
    searchHistory: z.array(z.string().trim().max(80)).max(20).optional().default([]),
  })
});

const syncActivitySchema = z.object({
  body: z.object({
    searchHistory: z.array(z.string().trim().max(80)).max(20).optional().default([]),
    name: z.string().trim().max(100).optional(),
    triggerEmail: z.boolean().optional().default(false),
  })
});

// @route   POST /api/newsletter/subscribe
// @desc    Subscribe user to newsletter & immediately send curated suggestion email based on search history
router.post('/subscribe', subscribeLimiter, optionalProtect, validate(subscribeSchema), async (req, res) => {
  try {
    const { email, name, searchHistory } = req.body;
    const cleanEmail = email.toLowerCase().trim();

    // Sanitize search tokens
    const validTokens = (Array.isArray(searchHistory) ? searchHistory : [])
      .map(k => String(k).trim())
      .filter(k => k.length >= 2)
      .slice(0, 15);

    let userId = null;
    let subscriberName = name || "";

    // If request has authenticated user, link their account and update notifications
    if (req.user && req.user._id) {
      userId = req.user._id;
      if (!subscriberName && req.user.name) {
        subscriberName = req.user.name;
      }

      await User.findByIdAndUpdate(req.user._id, {
        $set: { 'notifications.newsletter': true }
      }).catch(err => console.warn('Could not update user newsletter flag:', err.message));
    }

    // Upsert newsletter subscriber record
    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email: cleanEmail },
      {
        $set: {
          isActive: true,
          userId: userId || undefined,
          ...(subscriberName ? { name: subscriberName } : {}),
        },
        $addToSet: {
          searchHistory: { $each: validTokens }
        }
      },
      { returnDocument: 'after', upsert: true }
    );

    // Merge all accumulated search tokens for intelligent recommendations
    const combinedTokens = Array.from(new Set([
      ...(subscriber.searchHistory || []),
      ...validTokens,
    ]));

    // Dispatch curated suggestion email based on search history
    const emailResult = await sendPersonalizedNewsletter({
      email: cleanEmail,
      name: subscriber.name || subscriberName,
      searchHistory: combinedTokens,
    });

    return res.status(200).json({
      success: true,
      message: "Thank you for subscribing! We've sent a curated selection of stunning heirlooms matching your taste to your email.",
      data: {
        email: cleanEmail,
        recommendationsSent: emailResult.success,
        productsCount: emailResult.productsCount || 0,
      }
    });
  } catch (error) {
    console.error('Error subscribing to newsletter:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to process subscription. Please try again later.'
    });
  }
});

// @route   POST /api/newsletter/sync-activity
// @desc    Sync authenticated user's search/login activity to subscriber profile and trigger suggestions
router.post('/sync-activity', subscribeLimiter, protect, validate(syncActivitySchema), async (req, res) => {
  try {
    const { searchHistory, name, triggerEmail = false } = req.body;
    const targetEmail = (req.user?.email || '').toLowerCase().trim();

    if (!targetEmail) {
      return res.status(400).json({ success: false, message: 'Authenticated user email is required to sync activity' });
    }

    const validTokens = (Array.isArray(searchHistory) ? searchHistory : [])
      .map(k => String(k).trim())
      .filter(k => k.length >= 2)
      .slice(0, 15);

    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email: targetEmail },
      {
        $set: {
          userId: req.user._id,
          ...((name || req.user.name) ? { name: name || req.user.name } : {}),
        },
        $addToSet: {
          searchHistory: { $each: validTokens }
        }
      },
      { returnDocument: 'after', upsert: true }
    );

    let emailSent = false;
    // If triggerEmail is explicitly requested and subscriber hasn't received email in last 2 hours
    if (triggerEmail && validTokens.length > 0 && subscriber.isActive !== false) {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
      if (!subscriber.lastEmailSentAt || subscriber.lastEmailSentAt < twoHoursAgo) {
        const result = await sendPersonalizedNewsletter({
          email: targetEmail,
          name: subscriber.name || name || req.user.name || '',
          searchHistory: subscriber.searchHistory || validTokens,
        });
        emailSent = result.success;
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Activity synced successfully',
      emailSent
    });
  } catch (error) {
    console.error('Error syncing newsletter activity:', error);
    return res.status(500).json({ success: false, message: 'Failed to sync activity' });
  }
});

// @route   GET /api/newsletter/subscribers
// @desc    Admin endpoint to view subscribers and search interests
router.get('/subscribers', protect, admin, async (req, res) => {
  try {
    const subscribers = await NewsletterSubscriber.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const totalCount = await NewsletterSubscriber.countDocuments();

    res.status(200).json({
      success: true,
      count: totalCount,
      data: subscribers
    });
  } catch (error) {
    console.error('Error fetching subscribers:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

module.exports = router;

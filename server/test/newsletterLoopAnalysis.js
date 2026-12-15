const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

const dns = require('dns');
dns.setServers(["8.8.8.8", "8.8.4.4"]);

dotenv.config({ path: path.join(__dirname, '../.env') });

const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const Product = require('../models/Product');
const { findRecommendations, sendPersonalizedNewsletter, buildSuggestionEmailHtml } = require('../services/newsletterService');

async function runLoopAnalysis() {
  console.log("==================================================");
  console.log("🔬 STARTING NEWSLETTER & RECOMMENDATION LOOP ANALYSIS");
  console.log("==================================================\n");

  const results = [];

  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Step 0: Database Connected successfully to MongoDB Atlas.");

    // ---- LOOP TEST 1: Recommendation Engine matching search keywords ----
    console.log("\n🧪 Loop Test 1: Testing Product Recommendation Matching by Search History...");
    const sampleSearchHistory = ["necklace", "gold", "bangles"];
    const recommendations = await findRecommendations(sampleSearchHistory, 3);
    
    if (recommendations && recommendations.length > 0) {
      console.log(`✅ Loop Test 1 PASSED: Found ${recommendations.length} recommended products:`);
      recommendations.forEach((p, idx) => {
        console.log(`   ${idx + 1}. [${p.category}] ${p.name} - ${p.purity} (${p.weight || 'N/A'})`);
      });
      results.push({ test: "Recommendation Engine Matching", status: "PASSED" });
    } else {
      console.warn("⚠️ Loop Test 1 WARNING: No products matched search keywords.");
      results.push({ test: "Recommendation Engine Matching", status: "FAILED" });
    }

    // ---- LOOP TEST 2: HTML Email Generation ----
    console.log("\n🧪 Loop Test 2: Generating Luxury HTML Suggestion Email...");
    const html = buildSuggestionEmailHtml({
      name: "Rani Devi",
      products: recommendations,
      searchKeywords: sampleSearchHistory,
    });

    if (html && html.includes("Look at this stunning creation") && html.includes("AJ JEWELLERS")) {
      console.log("✅ Loop Test 2 PASSED: HTML email template rendered with luxury styling, product cards & links.");
      results.push({ test: "HTML Email Template Generation", status: "PASSED" });
    } else {
      console.warn("❌ Loop Test 2 FAILED: HTML email template missing expected headers.");
      results.push({ test: "HTML Email Template Generation", status: "FAILED" });
    }

    // ---- LOOP TEST 3: Subscriber Upsert & Email Dispatch ----
    console.log("\n🧪 Loop Test 3: Simulating Subscriber Lifecycle & Email Dispatch...");
    const testEmail = `loop_test_${Date.now()}@example.com`;
    
    // Save subscriber
    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email: testEmail },
      {
        $set: {
          name: "Loop Tester",
          isActive: true,
        },
        $addToSet: {
          searchHistory: { $each: sampleSearchHistory }
        }
      },
      { returnDocument: 'after', upsert: true }
    );

    console.log(`✅ Saved subscriber in MongoDB: ${subscriber.email}`);

    // Dispatch newsletter
    const dispatchResult = await sendPersonalizedNewsletter({
      email: testEmail,
      name: "Loop Tester",
      searchHistory: sampleSearchHistory,
    });

    if (dispatchResult.success) {
      console.log(`✅ Loop Test 3 PASSED: Suggestion email dispatched successfully (Products: ${dispatchResult.productsCount}).`);
      results.push({ test: "Subscriber Creation & Email Dispatch", status: "PASSED" });
    } else {
      console.warn(`⚠️ Loop Test 3 FAILED: Dispatch result:`, dispatchResult);
      results.push({ test: "Subscriber Creation & Email Dispatch", status: "FAILED" });
    }

    // ---- LOOP TEST 4: Verification of Updated Subscriber Metadata ----
    console.log("\n🧪 Loop Test 4: Verifying Subscriber State Persistence...");
    const updatedSubscriber = await NewsletterSubscriber.findOne({ email: testEmail }).lean();
    if (updatedSubscriber && updatedSubscriber.lastEmailSentAt && updatedSubscriber.lastSuggestedProductIds?.length > 0) {
      console.log("✅ Loop Test 4 PASSED: Subscriber record updated with timestamp and suggested product IDs:", {
        email: updatedSubscriber.email,
        lastEmailSentAt: updatedSubscriber.lastEmailSentAt,
        suggestedCount: updatedSubscriber.lastSuggestedProductIds.length,
        searchHistory: updatedSubscriber.searchHistory
      });
      results.push({ test: "Subscriber State Persistence", status: "PASSED" });
    } else {
      console.warn("❌ Loop Test 4 FAILED: Subscriber state was not persisted properly.");
      results.push({ test: "Subscriber State Persistence", status: "FAILED" });
    }

    // Clean up test document
    await NewsletterSubscriber.deleteOne({ email: testEmail });
    console.log(`\n🧹 Cleaned up temporary test subscriber: ${testEmail}`);

  } catch (error) {
    console.error("❌ Loop Analysis Encountered Error:", error);
    results.push({ test: "Loop Analysis Execution", status: "ERROR: " + error.message });
  } finally {
    await mongoose.disconnect();
    console.log("\n==================================================");
    console.log("📊 LOOP ANALYSIS SUMMARY REPORT");
    console.log("==================================================");
    results.forEach(r => console.log(`${r.status === 'PASSED' ? '✅' : '❌'} ${r.test}: ${r.status}`));
    console.log("==================================================\n");
  }
}

runLoopAnalysis();

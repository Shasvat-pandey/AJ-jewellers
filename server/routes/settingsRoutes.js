const express = require('express');
const router = express.Router();
const StoreSettings = require('../models/StoreSettings');
const { protect, admin } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { settingsSchema } = require('../validators/schema');

// @route   GET /api/settings
// @desc    Fetch store settings (Creates default if missing)
router.get('/', async (req, res) => {
  try {
    let settings = await StoreSettings.findOne();
    
    // If no settings exist yet, create default ones automatically
    if (!settings) {
      settings = await StoreSettings.create({}); 
    }
    
    res.status(200).json({ success: true, data: settings });
  } catch (error) {
    console.error("Error fetching settings:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   PUT /api/settings
// @desc    Update store settings
router.put('/', protect, admin, validate(settingsSchema), async (req, res) => {
  try {
    let settings = await StoreSettings.findOne();
    const { marketRates, businessInfo, notifications } = req.body;

    const cleanMarketRates = marketRates ? {
      ...(marketRates.rate24k !== undefined ? { rate24k: marketRates.rate24k } : {}),
      ...(marketRates.rate22k !== undefined ? { rate22k: marketRates.rate22k } : {}),
      ...(marketRates.rate18k !== undefined ? { rate18k: marketRates.rate18k } : {}),
      ...(marketRates.silver !== undefined ? { silver: marketRates.silver } : {}),
      ...(marketRates.diamond !== undefined ? { diamond: marketRates.diamond } : {}),
      ...(marketRates.lockDurationMinutes !== undefined ? { lockDurationMinutes: marketRates.lockDurationMinutes } : {}),
    } : null;

    const cleanBankDetails = businessInfo?.bankDetails ? {
      ...(businessInfo.bankDetails.accountName !== undefined ? { accountName: businessInfo.bankDetails.accountName } : {}),
      ...(businessInfo.bankDetails.accountNumber !== undefined ? { accountNumber: businessInfo.bankDetails.accountNumber } : {}),
      ...(businessInfo.bankDetails.bankName !== undefined ? { bankName: businessInfo.bankDetails.bankName } : {}),
      ...(businessInfo.bankDetails.ifscCode !== undefined ? { ifscCode: businessInfo.bankDetails.ifscCode } : {}),
      ...(businessInfo.bankDetails.upiId !== undefined ? { upiId: businessInfo.bankDetails.upiId } : {}),
    } : null;

    const cleanBusinessInfo = businessInfo ? {
      ...(businessInfo.businessName !== undefined ? { businessName: businessInfo.businessName } : {}),
      ...(businessInfo.tagline !== undefined ? { tagline: businessInfo.tagline } : {}),
      ...(businessInfo.logo !== undefined ? { logo: businessInfo.logo } : {}),
      ...(businessInfo.address !== undefined ? { address: businessInfo.address } : {}),
      ...(businessInfo.phone !== undefined ? { phone: businessInfo.phone } : {}),
      ...(businessInfo.email !== undefined ? { email: businessInfo.email } : {}),
      ...(businessInfo.gstin !== undefined ? { gstin: businessInfo.gstin } : {}),
      ...(businessInfo.pan !== undefined ? { pan: businessInfo.pan } : {}),
      ...(businessInfo.gstRate !== undefined ? { gstRate: businessInfo.gstRate } : {}),
    } : null;

    const cleanNotifications = notifications ? {
      ...(notifications.newOrders !== undefined ? { newOrders: notifications.newOrders } : {}),
      ...(notifications.lowStock !== undefined ? { lowStock: notifications.lowStock } : {}),
      ...(notifications.customerMessages !== undefined ? { customerMessages: notifications.customerMessages } : {}),
    } : null;

    if (settings) {
      if (cleanMarketRates) {
        settings.marketRates = {
          ...(settings.marketRates?.toObject ? settings.marketRates.toObject() : settings.marketRates),
          ...cleanMarketRates
        };
      }
      if (cleanBusinessInfo || cleanBankDetails) {
        const currentBiz = settings.businessInfo?.toObject ? settings.businessInfo.toObject() : (settings.businessInfo || {});
        settings.businessInfo = {
          ...currentBiz,
          ...(cleanBusinessInfo || {}),
          bankDetails: {
            ...(currentBiz.bankDetails || {}),
            ...(cleanBankDetails || {})
          }
        };
      }
      if (cleanNotifications) {
        settings.notifications = {
          ...(settings.notifications?.toObject ? settings.notifications.toObject() : settings.notifications),
          ...cleanNotifications
        };
      }

      const updatedSettings = await settings.save();
      res.status(200).json({ success: true, data: updatedSettings });
    } else {
      const newSettings = await StoreSettings.create({
        ...(cleanMarketRates ? { marketRates: cleanMarketRates } : {}),
        ...(cleanBusinessInfo || cleanBankDetails ? {
          businessInfo: { ...(cleanBusinessInfo || {}), ...(cleanBankDetails ? { bankDetails: cleanBankDetails } : {}) }
        } : {}),
        ...(cleanNotifications ? { notifications: cleanNotifications } : {})
      });
      res.status(201).json({ success: true, data: newSettings });
    }
  } catch (error) {
    console.error("Error updating settings:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

module.exports = router;
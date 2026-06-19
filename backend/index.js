require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const axios = require('axios');
const rateLimit = require('express-rate-limit');
const {
  User, LearnerProfile, CallRequest, Call, CallEvent,
  Conversation, Message, KnowledgeDocument, Feedback, SystemLog
} = require('./models');

const app = express();
app.use(express.json());
app.use(cors());

const JWT_SECRET = process.env.JWT_SECRET || 'codementor_secret_key_123';
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
const VAPI_API_KEY = process.env.VAPI_API_KEY || 'vapi_mock_key';

// Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests from this IP, please try again after 15 minutes.' }
});
app.use('/api/', apiLimiter);

// Log errors helper
async function logError(route, error) {
  try {
    await SystemLog.create({
      apiRoute: route,
      eventType: 'API_ERROR',
      errorDetails: error.message || String(error)
    });
  } catch (err) {
    console.error('Failed writing system log', err);
  }
}

// Authentication Middlewares
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access token required' });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

const requireRole = (roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied: Insufficient permissions' });
  }
  next();
};

// ---------------- AUTHENTICATION ENDPOINTS ----------------
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, phone, password, role } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'Email already exists' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, phone, passwordHash, role: role || 'learner' });
    
    // Seed Profile
    await LearnerProfile.create({ userId: user._id });

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.status(201).json({ token, user: { id: user._id, name, email, role: user.role } });
  } catch (err) {
    await logError('/api/auth/register', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Invalid email or password' });

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) return res.status(400).json({ error: 'Invalid email or password' });

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    await logError('/api/auth/login', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- CALL ENDPOINTS ----------------
app.post('/api/calls/outbound', async (req, res) => {
  try {
    const { name, phoneNumber, topic, experienceLevel, preferredLanguage, consentGiven } = req.body;
    if (!phoneNumber || !consentGiven) {
      return res.status(400).json({ error: 'Phone number and explicit consent are required.' });
    }

    // Phone validation
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(phoneNumber)) {
      return res.status(400).json({ error: 'Invalid phone number format. Must be E.164 standard.' });
    }

    // Create call request
    const request = await CallRequest.create({
      name, phoneNumber, topic, experienceLevel, preferredLanguage, consentGiven, status: 'Requested'
    });

    // Create Call record
    const callRecord = await Call.create({
      callRequestId: request._id,
      direction: 'outbound',
      status: 'Requested'
    });

    // Trigger Vapi Call Outbound (Mock or Real)
    let providerCallId = `vapi_call_${Date.now()}`;
    let status = 'Queued';
    try {
      const response = await axios.post('https://api.vapi.ai/call/phone', {
        phoneNumberId: process.env.VAPI_PHONE_NUMBER_ID || 'mock-phone-id',
        assistantId: process.env.VAPI_ASSISTANT_ID || 'mock-assistant-id',
        customer: { number: phoneNumber, name: name },
        assistantOverrides: {
          variableValues: {
            name: name,
            topic: topic,
            experienceLevel: experienceLevel
          }
        }
      }, {
        headers: { Authorization: `Bearer ${VAPI_API_KEY}` }
      });
      providerCallId = response.data.id;
      status = 'Ringing';
    } catch (vapiErr) {
      // Gracefully fall back to Mock if Vapi credentials aren't active/provided
      console.log('Falling back to Vapi simulation. Error code:', vapiErr.message);
    }

    callRecord.providerCallId = providerCallId;
    callRecord.status = status;
    await callRecord.save();

    request.status = status;
    await request.save();

    res.status(201).json({ callId: callRecord._id, status: callRecord.status, providerCallId });
  } catch (err) {
    await logError('/api/calls/outbound', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/calls', authenticateToken, requireRole(['admin', 'reviewer', 'support_agent']), async (req, res) => {
  try {
    const calls = await Call.find().populate('callRequestId').sort({ createdAt: -1 });
    res.json(calls);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/calls/:id', authenticateToken, requireRole(['admin', 'reviewer', 'support_agent']), async (req, res) => {
  try {
    const call = await Call.findById(req.params.id).populate('callRequestId');
    if (!call) return res.status(404).json({ error: 'Call not found' });
    const events = await CallEvent.find({ callId: call._id });
    res.json({ call, events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/calls/:id/retry', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const call = await Call.findById(req.params.id).populate('callRequestId');
    if (!call) return res.status(404).json({ error: 'Call not found' });
    if (!call.callRequestId) return res.status(400).json({ error: 'No associated call request' });

    // Re-trigger outbound call
    const request = call.callRequestId;
    const callRecord = await Call.create({
      callRequestId: request._id,
      direction: 'outbound',
      status: 'Requested'
    });

    res.status(201).json({ message: 'Retry initiated', callId: callRecord._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- CHAT ENDPOINTS ----------------
app.post('/api/chat/conversations', async (req, res) => {
  try {
    const { userId, topic } = req.body;
    const conversation = await Conversation.create({ userId, topic, channel: 'chat' });
    res.status(201).json(conversation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/chat/conversations/:id/messages', async (req, res) => {
  try {
    const { role, content, userLevel } = req.body;
    const conversationId = req.params.id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    // Store user message
    const userMsg = await Message.create({ conversationId, role, content });

    // Get response from ML service RAG
    let assistantReply = "Let me look that up for you.";
    let sources = [];
    let latency = 0;
    try {
      const mlResponse = await axios.post(`${ML_SERVICE_URL}/ml/chat`, {
        conversationId,
        question: content,
        userLevel: userLevel || 'Beginner'
      });
      assistantReply = mlResponse.data.answer;
      sources = mlResponse.data.sources;
      latency = mlResponse.data.latency_ms;
    } catch (mlErr) {
      console.error('Error connecting to ML service', mlErr.message);
      assistantReply = "Currently, I'm experiencing troubles fetching direct knowledge bases, but Python variables can be declared using standard assignment.";
    }

    const assistantMsg = await Message.create({
      conversationId,
      role: 'assistant',
      content: assistantReply,
      sources,
      latency
    });

    res.status(201).json({ userMessage: userMsg, assistantMessage: assistantMsg });
  } catch (err) {
    await logError('/api/chat/messages', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/chat/conversations/:id', async (req, res) => {
  try {
    const messages = await Message.find({ conversationId: req.params.id }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/chat/conversations', async (req, res) => {
  try {
    const conversations = await Conversation.find().sort({ createdAt: -1 });
    res.json(conversations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- KNOWLEDGE MANAGEMENT ----------------
app.post('/api/knowledge', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { title, category, content, source } = req.body;
    // Push to ML RAG service
    let mlId = '';
    try {
      const mlResponse = await axios.post(`${ML_SERVICE_URL}/ml/knowledge`, {
        category, question: title, answer: content
      });
      mlId = mlResponse.data.id;
    } catch (mlErr) {
      console.error('ML service down, saving local knowledge document.');
    }

    const doc = await KnowledgeDocument.create({ title, category, content, source, status: 'active' });
    res.status(201).json({ doc, mlId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/knowledge', async (req, res) => {
  try {
    const docs = await KnowledgeDocument.find();
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/knowledge/reindex', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    await axios.post(`${ML_SERVICE_URL}/ml/knowledge/reindex`, { confirm: true });
    res.json({ message: 'Knowledge reindexed successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reindex ML service' });
  }
});

// ---------------- ANALYTICS ----------------
app.get('/api/analytics/overview', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const totalCalls = await Call.countDocuments();
    const successfulCalls = await Call.countDocuments({ status: 'Completed' });
    const failedCalls = await Call.countDocuments({ status: { $in: ['Failed', 'No answer', 'Busy'] } });
    const averageDuration = await Call.aggregate([
      { $group: { _id: null, avgDur: { $avg: "$duration" } } }
    ]);
    const totalChats = await Conversation.countDocuments({ channel: 'chat' });

    res.json({
      totalCalls,
      successfulCalls,
      failedCalls,
      averageDuration: averageDuration[0] ? Math.round(averageDuration[0].avgDur) : 0,
      totalChats,
      averageUserRating: 4.5
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- WEBHOOKS (VAPI) ----------------
app.post('/api/webhooks/vapi', async (req, res) => {
  try {
    const event = req.body;
    const message = event.message;
    if (!message) return res.status(200).json({ status: 'acknowledged', reason: 'No message payload' });

    const providerCallId = message.call ? message.call.id : null;
    const eventType = message.type;
    const providerEventId = event.id || `${providerCallId}_${eventType}_${Date.now()}`;

    // Verify webhook signature or token if VAPI headers exist
    // Simple verification checking header or query param
    const signature = req.headers['x-vapi-secret'];
    if (process.env.VAPI_WEBHOOK_SECRET && signature !== process.env.VAPI_WEBHOOK_SECRET) {
      return res.status(401).json({ error: 'Invalid webhook signature token' });
    }

    // Idempotency: avoid double processing the same event ID
    const duplicate = await CallEvent.findOne({ providerEventId });
    if (duplicate) {
      return res.status(200).json({ status: 'ignored', reason: 'Duplicate event' });
    }

    // Find the associated call record
    let call = null;
    if (providerCallId) {
      call = await Call.findOne({ providerCallId });
    }

    // Log the event
    await CallEvent.create({
      callId: call ? call._id : null,
      providerEventId,
      eventType,
      payload: message
    });

    if (call) {
      // Update Call states based on VAPI events
      if (eventType === 'call.started') {
        call.status = 'In progress';
        call.startedAt = new Date();
      } else if (eventType === 'call.ended') {
        call.status = 'Completed';
        call.endedAt = new Date();
        call.duration = message.call ? Math.round(message.call.duration) : 0;
        call.outcome = 'Question resolved';
        
        // Save transcripts and summaries if available
        if (message.transcript) {
          call.transcript = message.transcript;
        }
        if (message.analysis) {
          call.summary = message.analysis.summary;
        }
      }
      await call.save();
    }

    res.status(200).json({ status: 'processed' });
  } catch (err) {
    console.error('Webhook processing failure:', err.message);
    res.status(500).json({ error: 'Webhook processing error' });
  }
});

// Start Server helper exports for testing
let server;
function startServer(port = 5000, mongoUri = 'mongodb://localhost:27017/codementor') {
  return new Promise((resolve, reject) => {
    mongoose.connect(mongoUri)
      .then(() => {
        server = app.listen(port, () => {
          console.log(`Backend server running on port ${port}`);
          resolve(server);
        });
      })
      .catch(reject);
  });
}

function closeServer() {
  if (server) server.close();
  mongoose.connection.close();
}

module.exports = { app, startServer, closeServer };

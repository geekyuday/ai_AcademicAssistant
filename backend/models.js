const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// Users Schema
const UserSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  role: { type: String, enum: ['admin', 'reviewer', 'support_agent', 'learner'], default: 'learner' },
  passwordHash: { type: String, required: true }
}, { timestamps: true });

// LearnerProfiles Schema
const LearnerProfileSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  experienceLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  learningGoals: [{ type: String }],
  preferredLanguage: { type: String, default: 'English' },
  preferredTechnologies: [{ type: String }]
}, { timestamps: true });

// CallRequests Schema
const CallRequestSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  phoneNumber: { type: String, required: true },
  consentGiven: { type: Boolean, required: true },
  topic: { type: String, required: true },
  experienceLevel: { type: String, default: 'Beginner' },
  preferredLanguage: { type: String, default: 'English' },
  scheduledAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['Requested', 'Queued', 'Ringing', 'In progress', 'Completed', 'Busy', 'No answer', 'Failed', 'Cancelled'], default: 'Requested' }
}, { timestamps: true });

// Calls Schema
const CallSchema = new Schema({
  callRequestId: { type: Schema.Types.ObjectId, ref: 'CallRequest' },
  providerCallId: { type: String, unique: true, sparse: true },
  direction: { type: String, enum: ['outbound', 'inbound'], default: 'outbound' },
  status: { type: String, default: 'Requested' },
  startedAt: { type: Date },
  answeredAt: { type: Date },
  endedAt: { type: Date },
  duration: { type: Number, default: 0 },
  failureReason: { type: String },
  recordingUrl: { type: String },
  transcript: { type: String },
  summary: { type: String },
  outcome: { type: String },
  metadata: { type: Schema.Types.Mixed }
}, { timestamps: true });

// CallEvents Schema
const CallEventSchema = new Schema({
  callId: { type: Schema.Types.ObjectId, ref: 'Call' },
  providerEventId: { type: String, unique: true, sparse: true },
  eventType: { type: String, required: true },
  payload: { type: Schema.Types.Mixed },
  receivedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Conversations Schema
const ConversationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  channel: { type: String, enum: ['chat', 'voice'], default: 'chat' },
  topic: { type: String },
  status: { type: String, default: 'active' },
  summary: { type: String }
}, { timestamps: true });

// Messages Schema
const MessageSchema = new Schema({
  conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
  role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
  content: { type: String, required: true },
  sources: [{ type: Schema.Types.Mixed }],
  tokenUsage: { type: Number, default: 0 },
  latency: { type: Number, default: 0 }
}, { timestamps: true });

// KnowledgeDocuments Schema
const KnowledgeDocumentSchema = new Schema({
  title: { type: String, required: true },
  category: { type: String, required: true },
  content: { type: String, required: true },
  source: { type: String },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });

// Feedback Schema
const FeedbackSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  callId: { type: Schema.Types.ObjectId, ref: 'Call' },
  conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation' },
  rating: { type: Number, min: 1, max: 5, required: true },
  comments: { type: String }
}, { timestamps: true });

// SystemLogs Schema
const SystemLogSchema = new Schema({
  apiRoute: { type: String },
  eventType: { type: String },
  errorDetails: { type: String },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = {
  User: mongoose.model('User', UserSchema),
  LearnerProfile: mongoose.model('LearnerProfile', LearnerProfileSchema),
  CallRequest: mongoose.model('CallRequest', CallRequestSchema),
  Call: mongoose.model('Call', CallSchema),
  CallEvent: mongoose.model('CallEvent', CallEventSchema),
  Conversation: mongoose.model('Conversation', ConversationSchema),
  Message: mongoose.model('Message', MessageSchema),
  KnowledgeDocument: mongoose.model('KnowledgeDocument', KnowledgeDocumentSchema),
  Feedback: mongoose.model('Feedback', FeedbackSchema),
  SystemLog: mongoose.model('SystemLog', SystemLogSchema)
};

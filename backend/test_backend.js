const request = require('supertest');
const { expect } = require('chai');
const mongoose = require('mongoose');
const { app, startServer, closeServer } = require('./index');
const { User, Call, CallRequest, CallEvent, Conversation } = require('./models');

const { MongoMemoryServer } = require('mongodb-memory-server');

describe('Node.js Backend API Suite', () => {
  let adminToken;
  let userId;
  let testCallId;
  let testConvId;
  let mongoServer;

  before(async function() {
    this.timeout(20000);
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    
    // Start testing database and server
    await startServer(5050, mongoUri);
    await User.deleteMany({});
    await Call.deleteMany({});
    await CallRequest.deleteMany({});
    await CallEvent.deleteMany({});
    await Conversation.deleteMany({});
  });

  after(async () => {
    await closeServer();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('should register a new administrator successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Admin User',
        email: 'admin@codementor.ai',
        phone: '+919999999999',
        password: 'secure_password_123',
        role: 'admin'
      });
    expect(res.status).to.equal(201);
    expect(res.body).to.have.property('token');
    adminToken = res.body.token;
    userId = res.body.user.id;
  });

  it('should reject invalid phone number format on outbound call', async () => {
    const res = await request(app)
      .post('/api/calls/outbound')
      .send({
        name: 'Rahul',
        phoneNumber: 'invalid-number',
        topic: 'Python roadmap',
        experienceLevel: 'Beginner',
        preferredLanguage: 'English',
        consentGiven: true
      });
    expect(res.status).to.equal(400);
    expect(res.body.error).to.include('Invalid phone number format');
  });

  it('should create an outbound call request with consent verified', async () => {
    const res = await request(app)
      .post('/api/calls/outbound')
      .send({
        name: 'Rahul',
        phoneNumber: '+919876543210',
        topic: 'Python decorators',
        experienceLevel: 'Beginner',
        preferredLanguage: 'English',
        consentGiven: true
      });
    expect(res.status).to.equal(201);
    expect(res.body).to.have.property('callId');
    testCallId = res.body.callId;
  });

  it('should handle Vapi Webhook call events and enforce idempotency', async () => {
    const providerCallId = 'vapi_test_call_id_101';
    
    // Create matching Call record
    await Call.create({
      providerCallId,
      direction: 'outbound',
      status: 'Requested'
    });

    const webhookPayload = {
      id: 'webhook_event_id_unique_999',
      message: {
        type: 'call.started',
        call: {
          id: providerCallId
        }
      }
    };

    // First delivery
    const res1 = await request(app)
      .post('/api/webhooks/vapi')
      .set('x-vapi-secret', process.env.VAPI_WEBHOOK_SECRET || '')
      .send(webhookPayload);
    expect(res1.status).to.equal(200);
    expect(res1.body.status).to.equal('processed');

    // Duplicate delivery check
    const res2 = await request(app)
      .post('/api/webhooks/vapi')
      .set('x-vapi-secret', process.env.VAPI_WEBHOOK_SECRET || '')
      .send(webhookPayload);
    expect(res2.status).to.equal(200);
    expect(res2.body.status).to.equal('ignored');
  });

  it('should reject unauthorized access to calls database', async () => {
    const res = await request(app)
      .get('/api/calls');
    expect(res.status).to.equal(401);
  });

  it('should create a chat conversation and fetch assistant reply', async () => {
    const convRes = await request(app)
      .post('/api/chat/conversations')
      .send({ userId, topic: 'Python syntax' });
    expect(convRes.status).to.equal(201);
    testConvId = convRes.body._id;

    const msgRes = await request(app)
      .post(`/api/chat/conversations/${testConvId}/messages`)
      .send({
        role: 'user',
        content: 'Explain lists and tuples.',
        userLevel: 'Beginner'
      });
    expect(msgRes.status).to.equal(201);
    expect(msgRes.body).to.have.property('assistantMessage');
  });
});
Length: 3244

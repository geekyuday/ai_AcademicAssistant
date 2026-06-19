import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Phone, MessageSquare, Shield, HelpCircle, User, 
  Terminal, Database, Play, AlertCircle, RefreshCw, 
  Settings, Award, BookOpen, Volume2, VolumeX, Copy, Check
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('landing');
  const [auth, setAuth] = useState(null);
  
  // Dashboard Analytics
  const [analytics, setAnalytics] = useState({
    totalCalls: 0,
    successfulCalls: 0,
    failedCalls: 0,
    averageDuration: 0,
    totalChats: 0,
    averageUserRating: 4.5
  });

  // Call Logs Database
  const [calls, setCalls] = useState([]);
  const [selectedCall, setSelectedCall] = useState(null);

  // Chat States
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatUserLevel, setChatUserLevel] = useState('Beginner');
  const [copiedId, setCopiedId] = useState(null);

  // Outbound Call Request Form
  const [callForm, setCallForm] = useState({
    name: '',
    phoneNumber: '',
    topic: 'Python basics',
    experienceLevel: 'Beginner',
    preferredLanguage: 'English',
    consentGiven: false,
    acknowledgement: false
  });
  const [callRequestStatus, setCallRequestStatus] = useState(null);
  const [currentCallId, setCurrentCallId] = useState(null);

  // Browser Voice Assistant State Simulation
  const [voiceState, setVoiceState] = useState('Not Connected');
  const [voiceDuration, setVoiceDuration] = useState(0);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceMessages, setVoiceMessages] = useState([]);

  // Auth Inputs
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');

  // Knowledge Form
  const [knowledgeForm, setKnowledgeForm] = useState({ title: '', category: 'python', content: '', source: '' });
  const [knowledgeList, setKnowledgeList] = useState([]);
  const [knowledgeStatus, setKnowledgeStatus] = useState(null);

  // Fetch initial analytics if logged in
  useEffect(() => {
    if (auth && auth.role === 'admin') {
      fetchAnalytics();
      fetchCalls();
      fetchConversations();
    }
  }, [auth]);

  // Load public knowledge documents
  useEffect(() => {
    fetchKnowledgeBase();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const res = await axios.get(`${API_BASE}/analytics/overview`, {
        headers: { Authorization: `Bearer ${auth.token}` }
      });
      setAnalytics(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCalls = async () => {
    try {
      const res = await axios.get(`${API_BASE}/calls`, {
        headers: { Authorization: `Bearer ${auth.token}` }
      });
      setCalls(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchConversations = async () => {
    try {
      const res = await axios.get(`${API_BASE}/chat/conversations`);
      setConversations(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchKnowledgeBase = async () => {
    try {
      const res = await axios.get(`${API_BASE}/knowledge`);
      setKnowledgeList(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Auth Functions
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await axios.post(`${API_BASE}/auth/login`, loginForm);
      setAuth(res.data);
      setActiveTab('dashboard');
    } catch (err) {
      setLoginError(err.response?.data?.error || 'Login failed');
    }
  };

  const handleLogout = () => {
    setAuth(null);
    setActiveTab('landing');
  };

  // Chat Actions
  const startNewChat = async () => {
    try {
      const res = await axios.post(`${API_BASE}/chat/conversations`, {
        topic: `Coding Help - ${chatUserLevel}`
      });
      setActiveConv(res.data);
      setMessages([]);
    } catch (err) {
      console.error(err);
    }
  };

  const sendChatMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeConv) return;

    const userText = chatInput;
    setChatInput('');
    
    // Optimistic local add
    setMessages(prev => [...prev, { role: 'user', content: userText }]);

    try {
      const res = await axios.post(`${API_BASE}/chat/conversations/${activeConv._id}/messages`, {
        role: 'user',
        content: userText,
        userLevel: chatUserLevel
      });
      setMessages(prev => [
        ...prev, 
        res.data.assistantMessage
      ]);
    } catch (err) {
      console.error(err);
    }
  };

  // Outbound Call Request Submit
  const handleRequestCall = async (e) => {
    e.preventDefault();
    setCallRequestStatus(null);

    if (!callForm.consentGiven || !callForm.acknowledgement) {
      setCallRequestStatus({ type: 'error', text: 'You must provide consent and acknowledge AI disclosure.' });
      return;
    }

    try {
      const res = await axios.post(`${API_BASE}/calls/outbound`, {
        name: callForm.name,
        phoneNumber: callForm.phoneNumber,
        topic: callForm.topic,
        experienceLevel: callForm.experienceLevel,
        preferredLanguage: callForm.preferredLanguage,
        consentGiven: callForm.consentGiven
      });
      setCallRequestStatus({ type: 'success', text: `Call scheduled successfully! Status: ${res.data.status}` });
      setCurrentCallId(res.data.callId);
    } catch (err) {
      setCallRequestStatus({ type: 'error', text: err.response?.data?.error || 'Call request failed' });
    }
  };

  // Browser Voice assistant Simulation
  const toggleVoiceAssistant = () => {
    if (voiceState === 'Not Connected') {
      setVoiceState('Connecting');
      setVoiceMessages([{ role: 'system', content: 'Connecting to CodeMentor Agent...' }]);
      
      setTimeout(() => {
        setVoiceState('Listening');
        setVoiceMessages(prev => [
          ...prev,
          { role: 'assistant', content: 'Hello, I am CodeMentor, an AI coding-support assistant. This call may be transcribed for quality. What would you like help with today?' }
        ]);
      }, 1500);
    } else {
      setVoiceState('Not Connected');
      setVoiceMessages([]);
    }
  };

  // Knowledge Upload
  const handleAddKnowledge = async (e) => {
    e.preventDefault();
    setKnowledgeStatus(null);
    try {
      await axios.post(`${API_BASE}/knowledge`, knowledgeForm, {
        headers: { Authorization: `Bearer ${auth.token}` }
      });
      setKnowledgeStatus({ type: 'success', text: 'Knowledge added & reindexed!' });
      setKnowledgeForm({ title: '', category: 'python', content: '', source: '' });
      fetchKnowledgeBase();
    } catch (err) {
      setKnowledgeStatus({ type: 'error', text: 'Failed to add knowledge' });
    }
  };

  // Helper copy code snippet
  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)' }}>
      {/* HEADER */}
      <header style={{ borderBottom: '1px solid var(--border)', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }} onClick={() => setActiveTab('landing')}>
          <div style={{ background: 'var(--accent)', padding: '0.5rem', borderRadius: '8px' }}>
            <Terminal size={20} />
          </div>
          <span style={{ fontWeight: 'bold', fontSize: '1.25rem' }}>CodeMentor <span className="gradient-text">AI</span></span>
        </div>
        <nav style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <button style={{ background: 'none', border: 'none', color: activeTab === 'chatbot' ? 'var(--accent-light)' : 'var(--text-secondary)', cursor: 'pointer' }} onClick={() => { setActiveTab('chatbot'); startNewChat(); }}>Chatbot</button>
          <button style={{ background: 'none', border: 'none', color: activeTab === 'voice' ? 'var(--accent-light)' : 'var(--text-secondary)', cursor: 'pointer' }} onClick={() => setActiveTab('voice')}>Browser Voice</button>
          <button style={{ background: 'none', border: 'none', color: activeTab === 'request-call' ? 'var(--accent-light)' : 'var(--text-secondary)', cursor: 'pointer' }} onClick={() => setActiveTab('request-call')}>Request Call</button>
          {auth ? (
            <>
              {auth.role === 'admin' && (
                <button style={{ background: 'none', border: 'none', color: activeTab === 'dashboard' ? 'var(--accent-light)' : 'var(--text-secondary)', cursor: 'pointer' }} onClick={() => setActiveTab('dashboard')}>Admin Dashboard</button>
              )}
              <button style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)', padding: '0.5rem 1rem', borderRadius: '8px', color: 'var(--text-primary)', cursor: 'pointer' }} onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <button style={{ backgroundColor: 'var(--accent)', border: 'none', padding: '0.5rem 1.25rem', borderRadius: '8px', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: '500' }} onClick={() => setActiveTab('login')}>Admin Login</button>
          )}
        </nav>
      </header>

      {/* CONTAINER */}
      <main style={{ flex: 1, padding: '2rem' }}>
        
        {/* LANDING PAGE */}
        {activeTab === 'landing' && (
          <div style={{ maxWidth: '1000px', margin: '0 auto', textAlign: 'center' }}>
            <h1 className="gradient-text" style={{ fontSize: '3rem', fontWeight: '800', marginBottom: '1.5rem' }}>Your 24/7 Personal Python & Full-Stack Career Coach</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.25rem', marginBottom: '3rem', maxWidth: '700px', marginInline: 'auto' }}>
              Connect with CodeMentor via outbound phone call, interactive browser voice, or smart web assistant. Learn python coding step-by-step from grounded developer documentation.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem', marginBottom: '4rem' }}>
              <div className="glass-card" style={{ padding: '2rem', cursor: 'pointer' }} onClick={() => { setActiveTab('chatbot'); startNewChat(); }}>
                <MessageSquare size={40} color="#6366f1" style={{ marginBottom: '1rem' }} />
                <h3>Chat with CodeMentor</h3>
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Ask coding questions, debug logic, and view structured, copyable code blocks.</p>
              </div>

              <div className="glass-card" style={{ padding: '2rem', cursor: 'pointer' }} onClick={() => setActiveTab('voice')}>
                <Volume2 size={40} color="#10b981" style={{ marginBottom: '1rem' }} />
                <h3>Talk in Browser</h3>
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Start an immediate audio chat assistant with real-time feedback right here.</p>
              </div>

              <div className="glass-card" style={{ padding: '2rem', cursor: 'pointer' }} onClick={() => setActiveTab('request-call')}>
                <Phone size={40} color="#f59e0b" style={{ marginBottom: '1rem' }} />
                <h3>Request an AI Call</h3>
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Submit your phone number to receive a personalized callback coaching session.</p>
              </div>
            </div>

            <div style={{ border: '1px solid var(--border)', padding: '2rem', borderRadius: '16px', backgroundColor: 'var(--bg-secondary)', textAlign: 'left' }}>
              <h2 style={{ marginBottom: '1rem' }}>AI Disclosure & Privacy Notice</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                CodeMentor is a custom AI model designed to assist with software engineering concepts. It is not a human assistant. Calls and messages are recorded, analyzed, and transcribed solely for developer instruction, quality evaluation, and next-step recommendations.
              </p>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>✓ Indian English Voice Profile</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>✓ Python & MERN Specialty</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>✓ Secure Sandbox Context</span>
              </div>
            </div>
          </div>
        )}

        {/* ADMIN LOGIN */}
        {activeTab === 'login' && (
          <div style={{ maxWidth: '400px', margin: '4rem auto' }} className="glass-card">
            <div style={{ padding: '2rem' }}>
              <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>Admin Portal Access</h2>
              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {loginError && (
                  <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error)', padding: '0.75rem', borderRadius: '8px', color: 'var(--error)', fontSize: '0.9rem' }}>
                    {loginError}
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Email Address</label>
                  <input 
                    type="email" 
                    required 
                    value={loginForm.email} 
                    onChange={e => setLoginForm({...loginForm, email: e.target.value})}
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Password</label>
                  <input 
                    type="password" 
                    required 
                    value={loginForm.password} 
                    onChange={e => setLoginForm({...loginForm, password: e.target.value})}
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  />
                </div>
                <button type="submit" style={{ backgroundColor: 'var(--accent)', border: 'none', padding: '0.75rem', borderRadius: '8px', color: 'var(--text-primary)', fontWeight: 'bold', cursor: 'pointer', marginTop: '0.5rem' }}>Sign In</button>
              </form>
            </div>
          </div>
        )}

        {/* CHATBOT */}
        {activeTab === 'chatbot' && (
          <div style={{ maxWidth: '900px', margin: '0 auto', display: 'grid', gridTemplateColumns: '250px 1fr', gap: '1.5rem', height: '600px' }}>
            {/* Sidebar configurations */}
            <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Select Experience Level</label>
                <select 
                  value={chatUserLevel} 
                  onChange={e => setChatUserLevel(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <button 
                onClick={startNewChat} 
                style={{ width: '100%', padding: '0.75rem', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', cursor: 'pointer' }}
              >
                + New Chat
              </button>

              <div style={{ marginTop: 'auto' }}>
                <h4 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>SUGGESTED TOPICS</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
                  <button onClick={() => setChatInput("What is the difference between a list and a tuple?")} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', textAlign: 'left', cursor: 'pointer' }}>List vs Tuple</button>
                  <button onClick={() => setChatInput("Explain Python decorators with a simple example.")} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', textAlign: 'left', cursor: 'pointer' }}>Explain Decorators</button>
                  <button onClick={() => setChatInput("Give me a 30-day Python learning plan.")} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', textAlign: 'left', cursor: 'pointer' }}>30-Day Plan</button>
                </div>
              </div>
            </div>

            {/* Chatbox main */}
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {messages.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '6rem' }}>
                    <MessageSquare size={48} style={{ marginInline: 'auto', marginBottom: '1rem' }} />
                    <p>Start conversation with CodeMentor. Enter your question below.</p>
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <div key={idx} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
                      <div style={{ 
                        backgroundColor: m.role === 'user' ? 'var(--accent)' : 'var(--bg-tertiary)', 
                        padding: '1rem', 
                        borderRadius: '12px',
                        border: m.role === 'user' ? 'none' : '1px solid var(--border)'
                      }}>
                        <p style={{ fontSize: '0.95rem', whiteSpace: 'pre-line' }}>{m.content}</p>
                        
                        {/* Render simple code box code helper */}
                        {m.content.includes("```") && (
                          <button 
                            onClick={() => {
                              const matches = m.content.match(/```(?:python)?([\s\S]+?)```/);
                              if (matches) copyToClipboard(matches[1], idx);
                            }}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.5rem', padding: '0.25rem 0.5rem', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem', color: 'var(--text-secondary)' }}
                          >
                            {copiedId === idx ? <Check size={12} color="#10b981" /> : <Copy size={12} />}
                            {copiedId === idx ? 'Copied' : 'Copy Code'}
                          </button>
                        )}

                        {m.sources && m.sources.length > 0 && (
                          <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.05)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Sources: {m.sources.map(s => s.title).join(', ')}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
              
              <form onSubmit={sendChatMessage} style={{ display: 'flex', gap: '0.75rem', padding: '1rem', borderTop: '1px solid var(--border)', backgroundColor: 'var(--bg-secondary)' }}>
                <input 
                  type="text" 
                  required 
                  value={chatInput} 
                  onChange={e => setChatInput(e.target.value)} 
                  placeholder={activeConv ? "Ask CodeMentor anything..." : "Click + New Chat first"}
                  disabled={!activeConv}
                  style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                />
                <button type="submit" disabled={!activeConv} style={{ backgroundColor: 'var(--accent)', border: 'none', padding: '0 1.5rem', borderRadius: '8px', color: 'var(--text-primary)', fontWeight: 'bold', cursor: 'pointer' }}>Send</button>
              </form>
            </div>
          </div>
        )}

        {/* BROWSER VOICE ASSISTANT */}
        {activeTab === 'voice' && (
          <div style={{ maxWidth: '500px', margin: '2rem auto' }} className="glass-card">
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <Volume2 size={64} color="var(--accent-light)" style={{ marginInline: 'auto', marginBottom: '1.5rem' }} />
              <h2>Voice Assistant Connection</h2>
              <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', marginBottom: '2rem' }}>
                Initiate a live audio conversation with CodeMentor right through your web browser.
              </p>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '2rem' }}>
                <button 
                  onClick={toggleVoiceAssistant} 
                  style={{ 
                    backgroundColor: voiceState === 'Not Connected' ? 'var(--accent)' : 'var(--error)', 
                    border: 'none', 
                    padding: '0.75rem 2rem', 
                    borderRadius: '50px', 
                    color: 'var(--text-primary)', 
                    fontWeight: 'bold', 
                    cursor: 'pointer' 
                  }}
                >
                  {voiceState === 'Not Connected' ? 'Connect Call' : 'Disconnect'}
                </button>
              </div>

              <div style={{ border: '1px solid var(--border)', padding: '1rem', borderRadius: '8px', backgroundColor: 'var(--bg-secondary)', textAlign: 'left' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Status:</span>
                  <span style={{ color: 'var(--accent-light)', fontWeight: 'bold' }}>{voiceState}</span>
                </div>
                {voiceMessages.length > 0 && (
                  <div style={{ maxHeight: '150px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
                    {voiceMessages.map((vm, i) => (
                      <p key={i} style={{ color: vm.role === 'assistant' ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                        <strong>{vm.role.toUpperCase()}:</strong> {vm.content}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* REQUEST CALL */}
        {activeTab === 'request-call' && (
          <div style={{ maxWidth: '600px', margin: '0 auto' }} className="glass-card">
            <div style={{ padding: '2.5rem' }}>
              <h2 style={{ marginBottom: '0.5rem' }}>Request an AI Phone Call</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Enter details below and our AI Call Center will call you right back.</p>

              <form onSubmit={handleRequestCall} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {callRequestStatus && (
                  <div style={{ 
                    backgroundColor: callRequestStatus.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)', 
                    border: `1px solid ${callRequestStatus.type === 'error' ? 'var(--error)' : 'var(--success)'}`, 
                    padding: '0.75rem', 
                    borderRadius: '8px', 
                    color: callRequestStatus.type === 'error' ? 'var(--error)' : 'var(--success)', 
                    fontSize: '0.9rem' 
                  }}>
                    {callRequestStatus.text}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Full Name</label>
                    <input 
                      type="text" 
                      required 
                      value={callForm.name} 
                      onChange={e => setCallForm({...callForm, name: e.target.value})}
                      placeholder="Rahul" 
                      style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Phone Number (E.164)</label>
                    <input 
                      type="text" 
                      required 
                      value={callForm.phoneNumber} 
                      onChange={e => setCallForm({...callForm, phoneNumber: e.target.value})}
                      placeholder="+919876543210" 
                      style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Topic of Interest</label>
                    <select 
                      value={callForm.topic} 
                      onChange={e => setCallForm({...callForm, topic: e.target.value})}
                      style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                    >
                      <option value="Python basics">Python basics</option>
                      <option value="Python decorators">Python decorators</option>
                      <option value="MERN architecture">MERN architecture</option>
                      <option value="Backend interviews">Backend interviews</option>
                      <option value="Developer roadmap">Developer roadmap</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Experience Level</label>
                    <select 
                      value={callForm.experienceLevel} 
                      onChange={e => setCallForm({...callForm, experienceLevel: e.target.value})}
                      style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input 
                      type="checkbox" 
                      checked={callForm.consentGiven} 
                      onChange={e => setCallForm({...callForm, consentGiven: e.target.checked})}
                    />
                    I explicitly consent to receive an automated AI coaching call.
                  </label>
                  <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input 
                      type="checkbox" 
                      checked={callForm.acknowledgement} 
                      onChange={e => setCallForm({...callForm, acknowledgement: e.target.checked})}
                    />
                    I acknowledge that this call is generated by an artificial intelligence.
                  </label>
                </div>

                <button type="submit" style={{ backgroundColor: 'var(--accent)', border: 'none', padding: '0.75rem', borderRadius: '8px', color: 'var(--text-primary)', fontWeight: 'bold', cursor: 'pointer', marginTop: '1rem' }}>Request Call Now</button>
              </form>
            </div>
          </div>
        )}

        {/* ADMIN DASHBOARD */}
        {activeTab === 'dashboard' && auth && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <h2>CodeMentor AI Administration Dashboard</h2>
            
            {/* OVERVIEW STATS */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.5rem' }}>
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Call Logs</span>
                <p style={{ fontSize: '2rem', fontWeight: 'bold', marginTop: '0.5rem' }}>{analytics.totalCalls}</p>
              </div>
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Successful Calls</span>
                <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--success)', marginTop: '0.5rem' }}>{analytics.successfulCalls}</p>
              </div>
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Failed Calls</span>
                <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--error)', marginTop: '0.5rem' }}>{analytics.failedCalls}</p>
              </div>
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Avg Call Duration</span>
                <p style={{ fontSize: '2rem', fontWeight: 'bold', marginTop: '0.5rem' }}>{analytics.averageDuration}s</p>
              </div>
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Chat Conversations</span>
                <p style={{ fontSize: '2rem', fontWeight: 'bold', marginTop: '0.5rem' }}>{analytics.totalChats}</p>
              </div>
            </div>

            {/* CALL LOG TABLE */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>Call Log Directory</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    <th style={{ padding: '1rem' }}>Caller ID</th>
                    <th style={{ padding: '1rem' }}>Direction</th>
                    <th style={{ padding: '1rem' }}>Duration</th>
                    <th style={{ padding: '1rem' }}>Status</th>
                    <th style={{ padding: '1rem' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {calls.map(c => (
                    <tr key={c._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', fontSize: '0.95rem' }}>
                      <td style={{ padding: '1rem' }}>{c.providerCallId || 'N/A'}</td>
                      <td style={{ padding: '1rem', textTransform: 'capitalize' }}>{c.direction}</td>
                      <td style={{ padding: '1rem' }}>{c.duration}s</td>
                      <td style={{ padding: '1rem', color: c.status === 'Completed' ? 'var(--success)' : 'var(--warning)' }}>{c.status}</td>
                      <td style={{ padding: '1rem' }}>
                        <button 
                          onClick={() => setSelectedCall(c)} 
                          style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)', padding: '0.25rem 0.75rem', borderRadius: '4px', color: 'var(--text-primary)', cursor: 'pointer' }}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* CALL DETAIL MODAL MOCK */}
            {selectedCall && (
              <div style={{ border: '1px solid var(--border)', padding: '2rem', borderRadius: '16px', backgroundColor: 'var(--bg-secondary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                  <h3>Call Analysis & webhooks metadata</h3>
                  <button onClick={() => setSelectedCall(null)} style={{ background: 'none', border: 'none', color: 'var(--error)', cursor: 'pointer' }}>Close</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                  <div>
                    <h4 style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Transcript</h4>
                    <p style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', padding: '1rem', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                      {selectedCall.transcript || 'No transcript payload received from Vapi yet.'}
                    </p>
                  </div>
                  <div>
                    <h4 style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>AI Summary Outcome</h4>
                    <p style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', padding: '1rem', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                      {selectedCall.summary || 'Summary pending call lifecycle end event.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* KNOWLEDGE BASE MANAGEMENT */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>Add Knowledge Base QA</h3>
                <form onSubmit={handleAddKnowledge} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {knowledgeStatus && (
                    <div style={{ color: knowledgeStatus.type === 'error' ? 'var(--error)' : 'var(--success)', fontSize: '0.9rem' }}>
                      {knowledgeStatus.text}
                    </div>
                  )}
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Question (Title)</label>
                    <input 
                      type="text" 
                      required 
                      value={knowledgeForm.title} 
                      onChange={e => setKnowledgeForm({...knowledgeForm, title: e.target.value})}
                      placeholder="e.g. What is python GIL?"
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Answer (Content)</label>
                    <textarea 
                      required 
                      rows={4}
                      value={knowledgeForm.content} 
                      onChange={e => setKnowledgeForm({...knowledgeForm, content: e.target.value})}
                      placeholder="Detail explanation..."
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <button type="submit" style={{ backgroundColor: 'var(--accent)', border: 'none', padding: '0.75rem', borderRadius: '8px', color: 'var(--text-primary)', fontWeight: 'bold', cursor: 'pointer' }}>Ingest & Reindex Document</button>
                </form>
              </div>

              <div className="glass-card" style={{ padding: '1.5rem', maxHeight: '450px', overflowY: 'auto' }}>
                <h3 style={{ marginBottom: '1rem' }}>Existing Knowledge Articles</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {knowledgeList.map(k => (
                    <div key={k._id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                      <strong style={{ fontSize: '0.9rem' }}>{k.title}</strong>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{k.content.substring(0, 80)}...</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '1rem 2rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        © 2026 CodeMentor AI. Built in compliance with secure AI disclosures. All rights reserved.
      </footer>
    </div>
  );
}

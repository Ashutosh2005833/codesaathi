// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../server/app.js';
import { createDatabase } from '../../server/db.js';
const creds = {fullName:'Test Student',email:'student@example.com',password:'GoodPass123!',confirmPassword:'GoodPass123!'};
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aElsAAAAASUVORK5CYII=','base64');
const config=()=>({databasePath:':memory:',isGeminiConfigured:true,geminiApiKey:'mock-secret',geminiModel:'mock-model',allowedOrigins:[],nodeEnv:'test',appBaseUrl:'http://localhost:5173'});
describe('Workspace integration (mock external services)',()=>{
  it('registers, updates profile, saves analysis and screenshot history, chats, isolates users and logs out',async()=>{
    const db=createDatabase(':memory:');
    const analysis={correctedCode:'print(1)',summary:{errorCount:1,warningCount:0},issues:[],securityAnalysis:{score:90},qualityAnalysis:{score:80}};
    const app=createApp({db,getConfig:config,analyzeCode:vi.fn().mockResolvedValue(analysis),analyzeImage:vi.fn().mockResolvedValue({detectedLanguage:'python',extractedCode:'Print(1)',correctedCode:'print(1)',issues:[]}),assistantChat:vi.fn().mockResolvedValue({english:'Fix capitalization',hindi:'बड़े अक्षर को ठीक करें',codeSnippet:'print(1)'})});
    try {
      const agent=request.agent(app);const other=request.agent(app);
      expect((await agent.get('/api/user/dashboard')).status).toBe(401);
      expect((await agent.post('/api/auth/register').send(creds)).status).toBe(201);
      expect((await agent.patch('/api/user/profile').send({fullName:'New Name'})).body.user.fullName).toBe('New Name');
      const review=await agent.post('/api/analyze').send({language:'python',code:'Print(1)'});expect(review.status).toBe(200);expect(review.body.historyId).toBeTruthy();
      const screenshot=await agent.post('/api/analyze-image').attach('image',png,{filename:'bug.png',contentType:'image/png'});expect(screenshot.status).toBe(200);expect(screenshot.body.historyId).toBeTruthy();
      const chat=await agent.post('/api/assistant/chat').field('message','Explain print').field('language','python');expect(chat.status).toBe(200);expect(chat.body.reply.hindi).toBeTruthy();
      expect((await agent.get(`/api/assistant/conversations/${chat.body.conversationId}`)).body.messages).toHaveLength(2);
      expect((await agent.get('/api/user/dashboard')).body.stats.totalAnalyses).toBe(2);
      expect((await other.post('/api/auth/register').send({...creds,email:'other@example.com'})).status).toBe(201);
      expect((await other.get(`/api/user/history/${review.body.historyId}`)).status).toBe(404);
      expect((await other.get(`/api/assistant/conversations/${chat.body.conversationId}`)).status).toBe(404);
      expect((await agent.post('/api/auth/logout')).status).toBe(200);
      expect((await agent.get('/api/user/dashboard')).status).toBe(401);
    }finally{db.close();}
  });
  it('sends reset link through injected mailer and accepts a new password',async()=>{
    const db=createDatabase(':memory:');const mailer={sendMail:vi.fn().mockResolvedValue({})};const app=createApp({db,getConfig:config,mailer});const agent=request.agent(app);
    try{await agent.post('/api/auth/register').send(creds);expect((await agent.post('/api/auth/forgot-password').send({email:creds.email})).status).toBe(200);const token=new URL(mailer.sendMail.mock.calls[0][0].resetUrl).searchParams.get('token');expect((await agent.post('/api/auth/reset-password').send({token,password:'NewPass123!',confirmPassword:'NewPass123!'})).status).toBe(200);expect((await agent.post('/api/auth/login').send({email:creds.email,password:'NewPass123!'})).status).toBe(200);}finally{db.close();}
  });
  it('blocks foreign origins and rejects spoofed uploads',async()=>{const db=createDatabase(':memory:');const app=createApp({db,getConfig:config});try{expect((await request(app).post('/api/auth/logout').set('Origin','https://evil.example')).status).toBe(403);expect((await request(app).post('/api/analyze-image').attach('image',Buffer.from('not an image'),{filename:'fake.png',contentType:'image/png'})).status).toBe(400);}finally{db.close();}});
});

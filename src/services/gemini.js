const { GoogleGenerativeAI } = require('@google/generative-ai');
const { GoogleAIFileManager } = require('@google/generative-ai/server');
const fs = require('fs');

let genAI = null;
let fileManager = null;

function getClient() {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY not set');
  if (!genAI) genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return genAI;
}

function getFileManager() {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY not set');
  if (!fileManager) fileManager = new GoogleAIFileManager(process.env.GEMINI_API_KEY);
  return fileManager;
}

function getModel(systemInstruction) {
  const client = getClient();
  return client.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    ...(systemInstruction
      ? { systemInstruction: { role: 'system', parts: [{ text: systemInstruction }] } }
      : {}),
  });
}

async function generate(prompt, { json = false } = {}) {
  const m = getModel();
  const result = await m.generateContent(prompt);
  const text = result.response.text();
  if (!json) return text;
  const cleaned = text.replace(/```json\n?|```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error(`Gemini did not return valid JSON: ${cleaned.slice(0, 200)}`);
  }
}

function cleanHistory(history) {
  const cleaned = (history || [])
    .filter((h) => h && h.content)
    .map((h) => ({
      role: h.role === 'model' ? 'model' : 'user',
      parts: [{ text: h.content }],
    }));
  while (cleaned.length && cleaned[0].role !== 'user') cleaned.shift();
  return cleaned;
}

async function chat(history, userMessage, systemContext) {
  const m = getModel(systemContext);
  const session = m.startChat({ history: cleanHistory(history) });
  const result = await session.sendMessage(userMessage);
  return result.response.text();
}

async function chatWithFiles(history, userMessage, systemContext, fileParts = []) {
  const m = getModel(systemContext);
  const session = m.startChat({ history: cleanHistory(history) });
  const messageParts = [...fileParts, { text: userMessage }];
  const result = await session.sendMessage(messageParts);
  return result.response.text();
}

async function uploadFile(filePath, mimeType, displayName) {
  const fm = getFileManager();
  const upload = await fm.uploadFile(filePath, { mimeType, displayName });
  return upload.file;
}

async function getFile(name) {
  const fm = getFileManager();
  return fm.getFile(name);
}

async function deleteFile(name) {
  const fm = getFileManager();
  try {
    await fm.deleteFile(name);
  } catch (err) {
    console.error('[gemini] deleteFile failed:', err.message);
  }
}

function fileExists(filePath) {
  try {
    return fs.existsSync(filePath);
  } catch {
    return false;
  }
}

module.exports = {
  generate,
  chat,
  chatWithFiles,
  uploadFile,
  getFile,
  deleteFile,
  fileExists,
};

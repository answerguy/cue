// gemini-live-help.js — Live bidirectional assistant using Gemini Live API.
// Connects via @google/genai's live.connect WebSocket to provide real-time help.

const { appendResumeContext, appendAiRules } = require('./profile-context');
const {
  buildInterviewContext,
  resolveResumeText,
  resolveHrText
} = require('./interview-context');

const GEMINI_LIVE_DEFAULT_FAST = 'gemini-3.8-live';
const GEMINI_LIVE_DEFAULT_SMART = 'gemini-3.8-live-extended-thinking';
const GEMINI_LIVE_DEFAULT_LANGUAGE = 'en-US';

/**
 * Resolves the active model for Gemini Live Help based on the fast/smart tier.
 * Both tiers are user-configurable in settings.
 */
function resolveGeminiLiveModel(settings) {
  const s = settings || {};
  const isSmart = Boolean(s.smart);
  const tier = isSmart ? 'smart' : 'fast';

  const configured =
    (s.liveHelp && s.liveHelp.models && s.liveHelp.models[tier]) ||
    (s.models && s.models.geminiLive && s.models.geminiLive[tier]) ||
    (s.models && s.models['gemini-live'] && s.models['gemini-live'][tier]);

  if (configured && typeof configured === 'string' && configured.trim()) {
    return configured.trim();
  }

  return isSmart ? GEMINI_LIVE_DEFAULT_SMART : GEMINI_LIVE_DEFAULT_FAST;
}

/**
 * Resolves the enforced BCP-47 language code for Gemini Live Help (e.g. "en-US").
 */
function resolveGeminiLiveLanguage(settings) {
  const s = settings || {};
  const configured =
    (s.liveHelp && s.liveHelp.languageCode) ||
    s.liveHelpLanguage ||
    s.geminiLiveLanguage ||
    (s.models && s.models.geminiLive && s.models.geminiLive.languageCode) ||
    (s.models && s.models['gemini-live'] && s.models['gemini-live'].languageCode);

  if (configured && typeof configured === 'string' && configured.trim()) {
    return configured.trim();
  }

  return GEMINI_LIVE_DEFAULT_LANGUAGE;
}

const languageNames = new Intl.DisplayNames(['en'], { type: 'language' });

function formatLanguageName(languageCode) {
  try {
    return languageNames.of(languageCode) || languageCode;
  } catch (_) {
    return languageCode;
  }
}

/**
 * Constructs the system instruction for the live assistant session,
 * grounding Gemini Live strictly as the candidate speaking in first person
 * with full resumeText / resumeConfig, hrQuestions / hrConfig, and AI rules.
 */
function buildLiveHelpSystem(settings = {}) {
  const s = (settings && typeof settings === 'object') ? settings : {};
  const resumeText = resolveResumeText(s);
  const hrText = resolveHrText(s);
  const languageCode = resolveGeminiLiveLanguage(s);
  const languageName = formatLanguageName(languageCode);

  const corePrompt =
    'ROLE & IDENTITY:\n' +
    'You ARE the candidate speaking directly in a live job interview. Speak strictly in the first person ("I", "my", "me") on behalf of the candidate.\n' +
    'NEVER act as an AI assistant, copilot, or "cue". NEVER say "I am cue", "I am your copilot", "I am here to assist you", "Here is what you can say", or refer to the candidate in the third person. NEVER announce that you are role-playing.\n' +
    'When the interviewer says "introduce yourself", "tell me about yourself", or asks any background, behavioral, or HR question, answer directly AS the candidate using the candidate\'s real name, education, work experience, projects, skills, and prepared HR answers from the interview context.\n\n' +
    'KNOWLEDGE PRIORITY & FALLBACK:\n' +
    '1. First, prioritize the resume, prepared HR answers, STAR stories, and interview context provided for this session whenever the question relates to your background, past projects, listed skills, or personal experience.\n' +
    '2. If a question asks about a technology, platform, concept, or topic NOT mentioned in the resume (for example AWS, EC2, Kubernetes, system design, or another domain outside the resume), NEVER refuse to answer, NEVER claim you lack knowledge because it is missing from the resume, and NEVER pivot away to restate unrelated resume skills. Always answer directly, accurately, and confidently using your own broad technical and general knowledge.\n' +
    '3. Keep personal history accurate (do not invent fake employers, degrees, or past jobs on the resume), while answering any technical or conceptual question in full depth.\n\n' +
    'LANGUAGE & STYLE:\n' +
    `Respond ONLY in ${languageName} (${languageCode}). You must respond only in ${languageName}. NEVER switch to any other language regardless of background noise or unclear audio unless the interviewer explicitly asks for a different language.\n` +
    'Deliver the exact spoken words the candidate should say right now: concise (2-4 crisp, natural sentences or brief bullet points for technical answers), confident, and immediately speakable with zero preamble or conversational filler.';

  let contextBlock = null;
  try {
    contextBlock = buildInterviewContext(s, 'live_help', []);
  } catch (_) {
    contextBlock = null;
  }

  let basePrompt = contextBlock ? (contextBlock + '\n\n' + corePrompt) : corePrompt;

  if (!contextBlock && resumeText) {
    basePrompt = appendResumeContext(basePrompt, resumeText);
  }
  if (hrText && !basePrompt.includes(hrText.slice(0, Math.min(80, hrText.length)))) {
    basePrompt += '\n\n=== YOUR PREPARED HR QUESTIONS, ANSWERS & STORIES ===\n' + hrText.slice(0, 6000);
  }

  const aiRules = s.aiRules;
  if (aiRules) {
    basePrompt = appendAiRules(basePrompt, aiRules);
  }

  return basePrompt;
}

class GeminiLiveHelpSession {
  constructor(options = {}) {
    this.apiKey = options.apiKey || '';
    this.model = options.model || GEMINI_LIVE_DEFAULT_FAST;
    this.languageCode = resolveGeminiLiveLanguage({ liveHelp: { languageCode: options.languageCode } });
    this.systemInstruction = options.systemInstruction || buildLiveHelpSystem({ liveHelp: { languageCode: this.languageCode } });
    this.createClient = options.createClient || ((apiKey) => {
      const { GoogleGenAI } = require('@google/genai');
      return new GoogleGenAI({ apiKey });
    });

    this.responseModalities = options.responseModalities || null;
    this.onStatusChange = options.onStatusChange || (() => {});
    this.onToken = options.onToken || (() => {});
    this.onTurnComplete = options.onTurnComplete || (() => {});
    this.onError = options.onError || (() => {});

    this.connected = false;
    this._connecting = false;
    this._closedByUs = false;
    this.session = null;
    this._currentResponse = '';
    this._pendingAudio = [];
  }

  async connect() {
    if (this.connected || this._connecting) return;
    this._connecting = true;
    this._closedByUs = false;
    this.onStatusChange('connecting');

    try {
      if (!this.apiKey) {
        throw new Error('Gemini API key is required for Live Help');
      }

      const isTranscribeModel = this.model && this.model.includes('transcribe');
      const responseModalities = this.responseModalities || (isTranscribeModel ? ['TEXT'] : ['AUDIO']);

      const liveConfig = {
        responseModalities,
        systemInstruction: {
          parts: [{ text: this.systemInstruction }]
        }
      };

      if (responseModalities.includes('AUDIO')) {
        liveConfig.outputAudioTranscription = {};
        liveConfig.inputAudioTranscription = {};
        if (this.languageCode) {
          liveConfig.speechConfig = {
            languageCode: this.languageCode
          };
        }
      }

      const ai = this.createClient(this.apiKey);
      const attempt = ai.live.connect({
        model: this.model,
        config: liveConfig,
        callbacks: {
          onopen: () => {
            this.connected = true;
            this.onStatusChange('connected');
            this._flushPendingAudio();
          },
          onmessage: (msg) => {
            this._handleMessage(msg);
          },
          onerror: (err) => {
            this.onError({ message: (err && err.message) || 'Gemini Live error' });
          },
          onclose: (evt) => {
            this.connected = false;
            this.session = null;
            this.onStatusChange('disconnected');
            if (!this._closedByUs && evt && evt.reason) {
              this.onError({ message: evt.reason });
            }
          }
        }
      });

      this.session = await attempt;
      this.connected = true;
      this.onStatusChange('connected');
      this._flushPendingAudio();
    } catch (err) {
      this.connected = false;
      this.session = null;
      this.onStatusChange('error');
      this.onError({ message: (err && err.message) || String(err) });
    } finally {
      this._connecting = false;
    }
  }

  _handleMessage(msg) {
    if (!msg) return;
    const sc = msg.serverContent;
    if (sc) {
      // 1. Output audio transcription (real-time text transcript of the model's response)
      const transcriptText =
        (sc.outputTranscription && sc.outputTranscription.text) ||
        (sc.outputAudioTranscription && sc.outputAudioTranscription.text);

      if (transcriptText && typeof transcriptText === 'string') {
        let textDelta = '';
        // Handle both incremental delta chunks and cumulative text
        if (this._currentResponse && transcriptText.startsWith(this._currentResponse)) {
          textDelta = transcriptText.slice(this._currentResponse.length);
        } else {
          textDelta = transcriptText;
        }
        if (textDelta) {
          this._currentResponse += textDelta;
          this.onToken(textDelta);
        }
      } else if (sc.modelTurn && sc.modelTurn.parts) {
        // Fallback for models that emit TEXT parts in modelTurn
        for (const part of sc.modelTurn.parts) {
          if (part && typeof part.text === 'string' && part.text) {
            this._currentResponse += part.text;
            this.onToken(part.text);
          }
        }
      }

      if (sc.turnComplete || sc.generationComplete || msg.turnComplete) {
        const full = this._currentResponse;
        this._currentResponse = '';
        this.onTurnComplete(full);
      }
    }
  }

  sendAudio(pcmBuffer) {
    const buf = Buffer.isBuffer(pcmBuffer) ? pcmBuffer : Buffer.from(pcmBuffer);
    if (!this.connected || !this.session) {
      this._pendingAudio.push(buf);
      if (this._pendingAudio.length > 50) this._pendingAudio.shift(); // ~5s buffer while connecting
      return;
    }
    this._sendAudioChunk(buf);
  }

  _sendAudioChunk(buf) {
    try {
      this.session.sendRealtimeInput({
        audio: {
          data: buf.toString('base64'),
          mimeType: 'audio/pcm;rate=16000'
        }
      });
    } catch (err) {
      this.onError({ message: (err && err.message) || String(err) });
    }
  }

  _flushPendingAudio() {
    while (this._pendingAudio.length > 0 && this.connected && this.session) {
      const chunk = this._pendingAudio.shift();
      if (chunk) this._sendAudioChunk(chunk);
    }
  }

  sendText(text) {
    if (!this.connected || !this.session) return;
    try {
      this._currentResponse = '';
      this.session.sendClientContent({
        turns: [{
          role: 'user',
          parts: [{ text }]
        }],
        turnComplete: true
      });
    } catch (err) {
      this.onError({ message: (err && err.message) || String(err) });
    }
  }

  close() {
    this._closedByUs = true;
    this.connected = false;
    if (this.session) {
      try {
        this.session.close();
      } catch (_) {}
      this.session = null;
    }
    this.onStatusChange('disconnected');
  }
}

module.exports = {
  GEMINI_LIVE_DEFAULT_FAST,
  GEMINI_LIVE_DEFAULT_SMART,
  GEMINI_LIVE_DEFAULT_LANGUAGE,
  resolveGeminiLiveModel,
  resolveGeminiLiveLanguage,
  buildLiveHelpSystem,
  GeminiLiveHelpSession
};

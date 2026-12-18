import React, { useState, useRef } from 'react';
import { Sparkles, Mic, MicOff, Send, Volume2, X, Plus } from 'lucide-react';
import { apiRequest } from '../utils/api';

export default function AiVoiceAssistant({ lang, onAddToCart }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text:
        lang === 'te'
          ? 'నమస్కారం! మీకు కావలసిన సరుకులు లేదా వంటకాల గురించి అడగండి (ఉదా: "బిర్యానీకి కావలసిన సరుకులు" లేదా "₹20 లోపు బిస్కెట్లు").'
          : 'Namaste! Ask me for products, prices, or recipe ingredients (e.g. "I want to prepare biryani" or "Show biscuits under ₹20").',
      products: [],
    },
  ]);

  const recognitionRef = useRef(null);

  const speakText = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'te' ? 'te-IN' : 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (textToSend) => {
    const query = (textToSend ?? input).trim();
    if (!query) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: query, products: [] }]);
    setLoading(true);

    try {
      const res = await apiRequest('/api/public/ai-assistant', {
        method: 'POST',
        body: JSON.stringify({ message: query, lang }),
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, products: res.products || [] },
      ]);
      speakText(res.reply);
    } catch {
      const errMsg =
        lang === 'te'
          ? 'క్షమించండి, ప్రస్తుతం సహాయకుడు అందుబాటులో లేరు.'
          : 'Sorry, could not reach the shopping assistant right now.';
      setMessages((prev) => [...prev, { role: 'assistant', text: errMsg, products: [] }]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert(
        lang === 'te'
          ? 'మీ బ్రౌజర్‌లో వాయిస్ సపోర్ట్ లేదు. దయచేసి టైప్ చేయండి.'
          : 'Voice recognition is not supported in this browser. Please type your question.'
      );
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'te' ? 'te-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      sendMessage(transcript);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  return (
    <>
      {/* Floating AI Assistant Button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 bg-green-700 hover:bg-green-800 text-white px-4 py-3.5 rounded-full shadow-lg transition cursor-pointer"
        aria-label="AI Shopping Assistant"
      >
        <Sparkles className="w-5 h-5" />
        <span className="font-semibold text-sm hidden sm:inline">
          {lang === 'te' ? 'AI సహాయకుడు' : 'AI Assistant'}
        </span>
      </button>

      {/* Assistant Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-xl">
            <div className="p-4 bg-green-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                <div>
                  <h2 className="font-bold text-base">
                    {lang === 'te' ? 'AI & వాయిస్ సహాయకుడు' : 'AI & Voice Assistant'}
                  </h2>
                  <p className="text-xs text-green-100">
                    {lang === 'te' ? 'తెలుగు / English' : 'English & Telugu Voice'}
                  </p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="p-1.5 hover:bg-green-800 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      m.role === 'user'
                        ? 'bg-green-700 text-white'
                        : 'bg-white border border-gray-200 text-gray-800'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.role === 'assistant' && (
                      <button
                        onClick={() => speakText(m.text)}
                        className="mt-1.5 inline-flex items-center gap-1 text-xs text-green-700 hover:underline cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{lang === 'te' ? 'వినండి' : 'Listen'}</span>
                      </button>
                    )}
                  </div>

                  {m.products && m.products.length > 0 && (
                    <div className="mt-2 w-full space-y-2">
                      {m.products.map((p) => (
                        <div
                          key={p._id}
                          className="flex items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-gray-200 text-sm"
                        >
                          <div>
                            <p className="font-semibold text-gray-900">
                              {lang === 'te' && p.nameTe ? p.nameTe : p.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              ₹{p.price} • {p.unit} • Stock: {p.stock}
                            </p>
                          </div>
                          <button
                            onClick={() => onAddToCart(p)}
                            disabled={p.stock <= 0}
                            className="flex items-center gap-1 bg-green-700 hover:bg-green-800 disabled:bg-gray-300 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{lang === 'te' ? 'వేయండి' : 'Add'}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {loading && <p className="text-xs text-gray-500">Thinking...</p>}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 border-t border-gray-200 bg-white flex items-center gap-2"
            >
              <button
                type="button"
                onClick={toggleVoice}
                className={`p-2.5 rounded-xl cursor-pointer transition ${
                  listening ? 'bg-red-600 text-white animate-pulse' : 'bg-green-50 text-green-700 hover:bg-green-100'
                }`}
                title="Speak"
              >
                {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={lang === 'te' ? 'ఇక్కడ టైప్ చేయండి...' : 'Ask or speak...'}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
              <button
                type="submit"
                disabled={loading}
                className="p-2.5 bg-green-700 text-white rounded-xl hover:bg-green-800 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

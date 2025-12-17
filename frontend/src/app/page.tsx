"use client";
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Home() {
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // --- NEW: THE SPEAK FUNCTION (Add this!) ---
  const speak = (text: string) => {
    if (isMuted) return; // Don't speak if muted
    window.speechSynthesis.cancel(); // Stop any previous speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    const savedChat = localStorage.getItem("my-ai-chat");
    if (savedChat) {
      try {
        const parsed = JSON.parse(savedChat);
        if (Array.isArray(parsed)) setMessages(parsed);
      } catch (e) {
        localStorage.removeItem("my-ai-chat");
      }
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem("my-ai-chat", JSON.stringify(messages));
    }
  }, [messages]);

  const sendMessage = async () => {
    const trimmedInput = input.trim();
    if (!trimmedInput || isLoading) return;

    const userMessage = { role: "user", content: trimmedInput };
    const updatedHistory = [...messages, userMessage];
    
    setMessages(updatedHistory);
    setInput("");
    setIsLoading(true);

    try {
      const response = await axios.post(`${BACKEND_URL}/api/chat`, {
        messages: updatedHistory, 
      });

      const aiAnswer = response.data.answer;
      const aiMessage = { role: "assistant", content: aiAnswer };
      setMessages([...updatedHistory, aiMessage]);

      // Now this function will actually work!
      speak(aiAnswer);
      
    } catch (error) {
      console.error("Error:", error);
      alert("Failed to reach the AI. Make sure your Backend is running!");
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem("my-ai-chat");
    window.location.reload();
  };

  return (
    <main className="flex flex-col h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-gray-900 z-10">
        <h1 className="text-xl font-bold text-blue-400">Personal GPT</h1>
        <div className="flex items-center gap-4">
          {/* Mute Toggle moved here for a cleaner look */}
          <button 
            onClick={() => setIsMuted(!isMuted)} 
            className="text-lg p-2 hover:bg-gray-800 rounded-full transition-colors"
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? "🔇" : "🔊"}
          </button>
          <button onClick={clearChat} className="text-xs text-gray-500 hover:text-red-400 transition-colors">
            Clear Conversation
          </button>
        </div>
      </div>

      {/* Chat History Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] p-4 rounded-2xl shadow-md ${
              msg.role === "user" 
              ? "bg-blue-600 text-white rounded-tr-none" 
              : "bg-[#202123] text-gray-100 rounded-tl-none border border-gray-700"
            }`}>
              <div className="prose prose-invert text-sm leading-relaxed tracking-wide">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {msg.content}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-800 p-4 rounded-2xl rounded-tl-none border border-gray-700">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-.3s]"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-.5s]"></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <div className="p-4 bg-gray-900 border-t border-gray-800">
        <div className="max-w-4xl mx-auto flex gap-2">
          <input
            className="flex-1 p-4 bg-gray-800 border border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <button 
            onClick={sendMessage}
            className="bg-blue-600 px-6 py-4 rounded-xl font-bold hover:bg-blue-500 disabled:opacity-50 transition-colors shadow-lg"
            disabled={isLoading}
          >
            Send
          </button>
        </div>
      </div>
    </main>
  );
}
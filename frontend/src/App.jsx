import { useState } from 'react';
import Markdown from 'react-markdown';
import './App.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const extractCodeBlocks = (markdownText) => {
  const codeBlocks = [...markdownText.matchAll(/```[^\n]*\n?([\s\S]*?)```/g)]
    .map((match) => match[1].trim())
    .filter(Boolean);

  return codeBlocks.join('\n\n');
};

function App() {
  const [code, setCode] = useState('');
  const [review, setReview] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const generatedCode = extractCodeBlocks(review);
  const hasGeneratedCode = Boolean(generatedCode);

  const handleReview = async () => {
    if (!code.trim()) return;
    
    setLoading(true);
    setCopied(false);
    setReview(''); // Clear old review to give that "fresh" feel
    
    try {
      const res = await fetch(`${API_BASE_URL}/api/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          code, 
          language: 'javascript' 
        }),
      });
      
      if (!res.ok) throw new Error("Backend failed to respond");
      
      const data = await res.json();
      setReview(data.review);
    } catch (err) {
      console.error("Connection Error:", err);
      setReview("### ❌ Connection Error\nCould not reach the AI backend. Check if your Python server is running and CORS is configured.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyGeneratedCode = async () => {
    if (!hasGeneratedCode) return;

    await navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="app-wrapper">
      <header className="header">
        <div className="logo">CODE_REVIEWER</div>
        <div className="status-tag">
          {loading ? '● ANALYZING' : '● SYSTEM READY'}
        </div>
      </header>

      <main className="main-content">
        {/* LEFT SIDE: INPUT */}
        <section className="editor-section">
          <textarea
            className="code-editor"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="// Paste your code here..."
          />
          <button 
            onClick={handleReview} 
            disabled={loading || !code.trim()} 
            className="btn-review"
          >
            {loading ? 'Consulting Senior Dev...' : 'Run Review'}
          </button>
        </section>

        {/* RIGHT SIDE: OUTPUT */}
        <section className="review-section">
          {loading && (
            <div className="loading-container">
              <div className="spinner"></div>
              <p>Groq is processing at LPU speeds... ⚡</p>
            </div>
          )}

          {!loading && !review && (
            <div className="review-placeholder">
              Paste your code and hit "Run Review" to get a Senior-level audit.
            </div>
          )}

          {!loading && review && (
            <div>
              <div className="review-card">
                <Markdown>{review}</Markdown>
              </div>
              <button
                type="button"
                className="btn-copy-generated"
                onClick={handleCopyGeneratedCode}
                disabled={!hasGeneratedCode}
              >
                {hasGeneratedCode ? (copied ? '✅ Copied code!' : '📋 Copy generated code') : 'No generated code found'}
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
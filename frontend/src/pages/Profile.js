import React, { useEffect, useState, useCallback, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { speak, applyAccessibilityPrefs } from '../utils/voiceUtils';
import { THEME as T } from '../styles/theme';

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [progressList, setProgressList] = useState([]);
  const [quizAttempts, setQuizAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const [prefs, setPrefs] = useState({
    speechRate: parseFloat(localStorage.getItem('alp_speechRate')) || 0.9,
    speechPitch: parseFloat(localStorage.getItem('alp_speechPitch')) || 1.0,
    highContrast: localStorage.getItem('alp_highContrast') === 'true',
    fontScale: parseFloat(localStorage.getItem('alp_fontScale')) || 1.0,
  });

  const prefsRef = useRef(prefs);
  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };
        const [meRes, progRes, quizRes] = await Promise.all([
          axios.get(`${process.env.REACT_APP_API}/api/auth/me`, { headers }),
          axios.get(`${process.env.REACT_APP_API}/api/progress`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${process.env.REACT_APP_API}/api/quizzes/attempts/my`, { headers }).catch(() => ({ data: [] })),
        ]);
        setUser(meRes.data);
        if (meRes.data?.accessibilityPreferences) {
          setPrefs(meRes.data.accessibilityPreferences);
          applyAccessibilityPrefs(meRes.data.accessibilityPreferences);
        }
        setProgressList(progRes.data || []);
        setQuizAttempts(quizRes.data || []);
        setLoading(false);

        const name = meRes.data?.username || 'Student';
        speak(
          `Profile and accessibility settings for ${name}. ` +
          `You have ${progRes.data?.length || 0} courses in progress and ${quizRes.data?.length || 0} quiz attempts. ` +
          `Say faster, slower, high contrast, normal contrast, larger text, save, or back.`
        );
      } catch {
        setLoading(false);
        speak('Unable to load profile. Please try again.');
      }
    };
    fetchProfileData();
  }, []);

  const savePreferences = useCallback(async (nextPrefs = prefsRef.current) => {
    setSaving(true);
    setStatusMsg('');
    try {
      applyAccessibilityPrefs(nextPrefs);
      await axios.put(
        `${process.env.REACT_APP_API}/api/auth/preferences`,
        nextPrefs,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setStatusMsg('Accessibility preferences saved.');
      speak('Accessibility preferences saved.');
    } catch {
      setStatusMsg('Failed to save preferences.');
      speak('Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  }, []);

  const updatePref = useCallback((patch, announcement) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      applyAccessibilityPrefs(next);
      return next;
    });
    if (announcement) speak(announcement);
  }, []);

  useEffect(() => {
    const onVoiceCommand = (e) => {
      const cmd = (e.detail || '').toLowerCase();
      if (cmd.includes('faster')) {
        e.preventDefault();
        const nextRate = Math.min(1.8, +(prefsRef.current.speechRate + 0.15).toFixed(2));
        updatePref({ speechRate: nextRate }, `Speech rate set to ${nextRate}.`);
      } else if (cmd.includes('slower')) {
        e.preventDefault();
        const nextRate = Math.max(0.6, +(prefsRef.current.speechRate - 0.15).toFixed(2));
        updatePref({ speechRate: nextRate }, `Speech rate set to ${nextRate}.`);
      } else if (cmd.includes('high contrast')) {
        e.preventDefault();
        updatePref({ highContrast: true }, 'High contrast mode enabled.');
      } else if (cmd.includes('normal contrast')) {
        e.preventDefault();
        updatePref({ highContrast: false }, 'Normal contrast mode enabled.');
      } else if (cmd.includes('larger text')) {
        e.preventDefault();
        const nextScale = Math.min(1.5, +(prefsRef.current.fontScale + 0.15).toFixed(2));
        updatePref({ fontScale: nextScale }, `Text size set to ${Math.round(nextScale * 100)} percent.`);
      } else if (cmd.includes('save')) {
        e.preventDefault();
        savePreferences(prefsRef.current);
      } else if (cmd.includes('back') || cmd.includes('courses')) {
        e.preventDefault();
        speak('Returning to courses.');
        navigate('/courses');
      }
    };

    window.addEventListener('voiceCommand', onVoiceCommand);
    return () => window.removeEventListener('voiceCommand', onVoiceCommand);
  }, [navigate, savePreferences, updatePref]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: T.bg, fontFamily: T.font }}>
        <p role="status" aria-live="polite" className="text-base font-medium" style={{ color: T.textSec }}>
          Loading profile and accessibility settings...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: T.bg, color: T.textPri, fontFamily: T.font }}>
      {/* Top Bar */}
      <header
        className="flex items-center justify-between px-7 py-4 border-b"
        style={{ background: T.surface, borderColor: T.border }}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/courses')}
            className="px-3 py-1.5 text-sm rounded-lg border cursor-pointer"
            style={{ borderColor: T.border, color: T.textSec, background: 'transparent' }}
          >
            ← Back to Courses
          </button>
          <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: T.accent }}>
            Learner Profile & Accessibility
          </span>
        </div>
        <span className="text-sm font-medium" style={{ color: T.textSec }}>
          {user?.username} ({user?.role})
        </span>
      </header>

      <main className="max-w-5xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Accessibility Preferences Card */}
        <section
          aria-labelledby="a11y-heading"
          className="rounded-2xl border p-6 flex flex-col gap-5"
          style={{ background: T.surface, borderColor: T.border }}
        >
          <div>
            <h1 id="a11y-heading" className="text-xl font-bold m-0">
              Accessibility Preferences
            </h1>
            <p className="text-sm mt-1" style={{ color: T.textSec }}>
              Customize voice speed, pitch, contrast, and text scaling. Voice commands: “faster”, “slower”, “high contrast”, “save”.
            </p>
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Speech Rate: {prefs.speechRate.toFixed(2)}x</span>
            <input
              type="range"
              min="0.6"
              max="1.8"
              step="0.05"
              value={prefs.speechRate}
              onChange={(e) => updatePref({ speechRate: parseFloat(e.target.value) })}
              aria-label="Speech rate"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Speech Pitch: {prefs.speechPitch.toFixed(2)}</span>
            <input
              type="range"
              min="0.7"
              max="1.5"
              step="0.05"
              value={prefs.speechPitch}
              onChange={(e) => updatePref({ speechPitch: parseFloat(e.target.value) })}
              aria-label="Speech pitch"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Text Size: {Math.round(prefs.fontScale * 100)}%</span>
            <input
              type="range"
              min="0.9"
              max="1.5"
              step="0.05"
              value={prefs.fontScale}
              onChange={(e) => updatePref({ fontScale: parseFloat(e.target.value) })}
              aria-label="Text size scale"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl border cursor-pointer" style={{ borderColor: T.border }}>
            <span className="text-sm font-medium">High Contrast Mode (WCAG AAA)</span>
            <input
              type="checkbox"
              checked={prefs.highContrast}
              onChange={(e) => updatePref({ highContrast: e.target.checked })}
              aria-label="High contrast mode"
              className="w-5 h-5"
            />
          </label>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => savePreferences(prefs)}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer border-0"
              style={{ background: T.accent }}
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
            <button
              type="button"
              onClick={() => speak('Testing your current speech rate and pitch settings.')}
              className="px-4 py-2.5 rounded-xl text-sm font-medium border cursor-pointer"
              style={{ borderColor: T.border, background: T.surfaceHi, color: T.textPri }}
            >
              Test Voice
            </button>
          </div>

          {statusMsg && (
            <p role="status" aria-live="polite" className="text-sm font-medium" style={{ color: T.success }}>
              {statusMsg}
            </p>
          )}
        </section>

        {/* Learning Progress & Quiz History */}
        <section
          aria-labelledby="activity-heading"
          className="rounded-2xl border p-6 flex flex-col gap-5"
          style={{ background: T.surface, borderColor: T.border }}
        >
          <h2 id="activity-heading" className="text-xl font-bold m-0">
            Learning Progress & Quiz History
          </h2>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider mb-2" style={{ color: T.textSec }}>
              Courses in Progress ({progressList.length})
            </h3>
            {progressList.length === 0 ? (
              <p className="text-sm" style={{ color: T.textMuted }}>
                No courses started yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-2 list-none p-0 m-0">
                {progressList.map((item) => {
                  const total = item.course?.modules?.length || 0;
                  const done = item.completedModules?.length || 0;
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                  return (
                    <li
                      key={item._id}
                      className="p-3 rounded-xl border flex items-center justify-between"
                      style={{ borderColor: T.border, background: T.surfaceHi }}
                    >
                      <div>
                        <p className="text-sm font-semibold m-0">{item.course?.title || 'Course'}</p>
                        <p className="text-xs m-0 mt-0.5" style={{ color: T.textSec }}>
                          {done} of {total} modules completed
                        </p>
                      </div>
                      <span className="text-sm font-bold" style={{ color: T.accent }}>
                        {pct}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider mb-2" style={{ color: T.textSec }}>
              Recent Quiz Attempts ({quizAttempts.length})
            </h3>
            {quizAttempts.length === 0 ? (
              <p className="text-sm" style={{ color: T.textMuted }}>
                No quizzes completed yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-2 list-none p-0 m-0">
                {quizAttempts.map((att) => (
                  <li
                    key={att._id}
                    className="p-3 rounded-xl border flex items-center justify-between"
                    style={{ borderColor: T.border, background: T.surfaceHi }}
                  >
                    <div>
                      <p className="text-sm font-semibold m-0">{att.quiz?.title || 'Quiz'}</p>
                      <p className="text-xs m-0 mt-0.5" style={{ color: T.textSec }}>
                        Score: {att.score} / {att.totalQuestions}
                      </p>
                    </div>
                    <span
                      className="text-sm font-bold"
                      style={{ color: att.percentage >= 60 ? T.success : T.warning }}
                    >
                      {att.percentage}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Profile;

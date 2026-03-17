/**
 * OnboardingModal
 * Shown once after first login so the user can fill in their persona profile.
 * The answers drive AI-powered auto-replies later.
 */

import { useState } from 'react';

const STEPS = [
  {
    key: 'role',
    question: "What's your primary role?",
    type: 'radio',
    options: ['Project Manager', 'Developer', 'Designer', 'QA Engineer', 'Other'],
  },
  {
    key: 'comm_style',
    question: 'How would you describe your communication style?',
    type: 'radio',
    options: ['Formal', 'Casual', 'Concise', 'Detailed'],
  },
  {
    key: 'goal',
    question: 'What is your main goal in this workspace?',
    type: 'radio',
    options: ['Work coordination', 'Quick updates', 'Deep discussions', 'Knowledge sharing'],
  },
  {
    key: 'tone',
    question: 'Which tone fits you best?',
    type: 'radio',
    options: ['Professional', 'Friendly', 'Direct', 'Empathetic'],
  },
  {
    key: 'interests',
    question: 'What topics are you most interested in? (pick all that apply)',
    type: 'checkbox',
    options: ['Frontend', 'Backend', 'Design', 'Sprint Planning', 'DevOps', 'General'],
  },
  {
    key: 'bio',
      question: "Anything else you'd like others (and the AI) to know about you?",
    type: 'textarea',
    placeholder: 'Short bio — optional',
  },
];

const OnboardingModal = ({ username, onComplete, onClose }) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({
    role: '',
    comm_style: '',
    goal: '',
    tone: '',
    interests: [],
    bio: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  // ── answer handlers ────────────────────────────────────────────────────────
  const handleRadio = (value) => {
    setAnswers(prev => ({ ...prev, [current.key]: value }));
  };

  const handleCheckbox = (value) => {
    setAnswers(prev => {
      const already = prev.interests.includes(value);
      return {
        ...prev,
        interests: already
          ? prev.interests.filter(i => i !== value)
          : [...prev.interests, value],
      };
    });
  };

  const handleTextarea = (e) => {
    setAnswers(prev => ({ ...prev, bio: e.target.value }));
  };

  // ── navigation ─────────────────────────────────────────────────────────────
  const canProceed = () => {
    const val = answers[current.key];
    if (current.type === 'radio') return !!val;
    if (current.type === 'checkbox') return true; // optional multi-select
    return true; // bio is optional
  };

  const handleNext = () => {
    if (!canProceed()) {
      setError('Please select an option to continue.');
      return;
    }
    setError('');
    setStep(s => s + 1);
  };

  const handleBack = () => {
    setError('');
    setStep(s => s - 1);
  };

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    try {
      await onComplete(answers);
    } catch (e) {
      setError('Failed to save persona. Please try again.');
      setSaving(false);
    }
  };

  // ── render helpers ─────────────────────────────────────────────────────────
  const renderInput = () => {
    if (current.type === 'radio') {
      return (
        <div style={styles.optionList}>
          {current.options.map(opt => {
            const selected = answers[current.key] === opt;
            return (
              <button
                key={opt}
                style={{ ...styles.optionBtn, ...(selected ? styles.optionBtnSelected : {}) }}
                onClick={() => handleRadio(opt)}
              >
                {selected ? '●' : '○'} {opt}
              </button>
            );
          })}
        </div>
      );
    }

    if (current.type === 'checkbox') {
      return (
        <div style={styles.optionList}>
          {current.options.map(opt => {
            const checked = answers.interests.includes(opt);
            return (
              <button
                key={opt}
                style={{ ...styles.optionBtn, ...(checked ? styles.optionBtnSelected : {}) }}
                onClick={() => handleCheckbox(opt)}
              >
                {checked ? '☑' : '☐'} {opt}
              </button>
            );
          })}
        </div>
      );
    }

    if (current.type === 'textarea') {
      return (
        <textarea
          style={styles.textarea}
          placeholder={current.placeholder}
          value={answers.bio}
          onChange={handleTextarea}
          rows={4}
        />
      );
    }
  };

  // ── main render ────────────────────────────────────────────────────────────
  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <span style={styles.waveEmoji}>👋</span>
            <div>
              <h2 style={styles.title}>Welcome, {username}!</h2>
              <p style={styles.subtitle}>Quick setup to personalise your experience</p>
            </div>
          </div>
          <button style={styles.skipBtn} onClick={onClose} title="Skip setup">
            Skip
          </button>
        </div>

        {/* Progress */}
        <div style={styles.progressBar}>
          <div
            style={{
              ...styles.progressFill,
              width: `${((step + 1) / STEPS.length) * 100}%`,
            }}
          />
        </div>
        <p style={styles.stepLabel}>
          Step {step + 1} of {STEPS.length}
        </p>

        {/* Question */}
        <div style={styles.body}>
          <p style={styles.question}>{current.question}</p>
          {renderInput()}
          {error && <p style={styles.error}>{error}</p>}
        </div>

        {/* Footer buttons */}
        <div style={styles.footer}>
          {step > 0 && (
            <button style={styles.backBtn} onClick={handleBack}>
              ← Back
            </button>
          )}
          <div style={styles.footerSpacer} />
          {isLast ? (
            <button
              style={{ ...styles.nextBtn, ...(saving ? styles.nextBtnDisabled : {}) }}
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? 'Saving…' : '✓ Finish Setup'}
            </button>
          ) : (
            <button style={styles.nextBtn} onClick={handleNext}>
              Next →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ── styles ─────────────────────────────────────────────────────────────────────
const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(40,25,10,0.42)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: '14px',
    width: '480px',
    maxWidth: '95vw',
    boxShadow: '0 8px 28px rgba(60,40,10,0.16)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1.1rem 1.5rem 0.7rem',
    borderBottom: '1px solid #e2d9ce',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  waveEmoji: {
    fontSize: '2rem',
  },
  title: {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#3d2f1e',
  },
  subtitle: {
    margin: '2px 0 0',
    fontSize: '0.8rem',
    color: '#8a7868',
  },
  skipBtn: {
    background: 'none',
    border: '1px solid #d6c9b7',
    borderRadius: '6px',
    padding: '0.3rem 0.7rem',
    cursor: 'pointer',
    fontSize: '0.8rem',
    color: '#8a7868',
  },
  progressBar: {
    height: '4px',
    backgroundColor: '#e2d9ce',
    margin: '0 1.5rem',
    borderRadius: '2px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#8b7355',
    borderRadius: '2px',
    transition: 'width 0.3s ease',
  },
  stepLabel: {
    margin: '0.4rem 1.5rem 0',
    fontSize: '0.78rem',
    color: '#aaa',
  },
  body: {
    padding: '1.25rem 1.5rem',
    minHeight: '180px',
  },
  question: {
    margin: '0 0 0.85rem',
    fontSize: '0.97rem',
    fontWeight: '600',
    color: '#3d2f1e',
    lineHeight: 1.4,
  },
  optionList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  optionBtn: {
    padding: '0.45rem 0.85rem',
    borderRadius: '20px',
    border: '1.5px solid #d6c9b7',
    background: '#faf7f4',
    cursor: 'pointer',
    fontSize: '0.85rem',
    color: '#3d2f1e'
  },
  optionBtnSelected: {
    borderColor: '#8b7355',
    background: '#8b7355',
    color: '#fff',
  },
  textarea: {
    width: '100%',
    borderRadius: '7px',
    border: '1.5px solid #d6c9b7',
    padding: '0.6rem 0.75rem',
    fontSize: '0.88rem',
    resize: 'vertical',
    outline: 'none',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
    backgroundColor: '#faf7f4',
    color: '#3d2f1e',
  },
  error: {
    margin: '0.5rem 0 0',
    color: '#b94040',
    fontSize: '0.82rem',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    padding: '0.7rem 1.5rem 1.1rem',
    borderTop: '1px solid #e2d9ce',
  },
  footerSpacer: {
    flex: 1,
  },
  backBtn: {
    padding: '0.5rem 1rem',
    borderRadius: '7px',
    border: '1.5px solid #d6c9b7',
    background: '#faf7f4',
    cursor: 'pointer',
    fontSize: '0.85rem',
    color: '#8a7868',
  },
  nextBtn: {
    padding: '0.5rem 1.2rem',
    borderRadius: '7px',
    border: 'none',
    background: '#8b7355',
    color: '#fff',
    cursor: 'pointer',
    fontSize: '0.88rem',
    fontWeight: '600',
  },
  nextBtnDisabled: {
    background: '#d6c9b7',
    cursor: 'not-allowed',
  },
};

export default OnboardingModal;

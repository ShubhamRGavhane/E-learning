import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';
import ConfirmModal from '../../components/ConfirmModal';

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function TakeTest() {
  const { id: testId } = useParams();
  const navigate = useNavigate();

  const [test, setTest] = useState(null);
  const [selected, setSelected] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const submittedRef = useRef(false);
  const storageKey = `test_progress_${testId}`;

  useEffect(() => {
    apiClient
      .get(`/tests/${testId}`)
      .then((res) => {
        const t = res.data.test;
        setTest(t);

        const savedRaw = localStorage.getItem(storageKey);
        if (savedRaw) {
          try {
            const saved = JSON.parse(savedRaw);
            if (saved.endTime) {
              setSelected(saved.selected || {});
              const remaining = Math.max(0, Math.floor((saved.endTime - Date.now()) / 1000));
              setSecondsLeft(remaining);
              return;
            }
          } catch {
            localStorage.removeItem(storageKey);
          }
        }

        const endTime = Date.now() + t.durationMinutes * 60 * 1000;
        localStorage.setItem(storageKey, JSON.stringify({ endTime, selected: {} }));
        setSecondsLeft(t.durationMinutes * 60);
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [testId, storageKey]);

  const submitAnswers = async () => {
    if (!test || submittedRef.current) return;
    submittedRef.current = true;
    setConfirmOpen(false);
    setSubmitting(true);
    setError('');

    try {
      const answers = test.questions.map((q) => ({
        questionId: q._id,
        selectedOptionIndex:
          selected[q._id] !== undefined ? selected[q._id] : null,
      }));

      const res = await apiClient.post(`/tests/${testId}/submit`, { answers });
      localStorage.removeItem(storageKey);
      navigate(`/student/results/${res.data.attempt._id}`, { replace: true });
    } catch (err) {
      submittedRef.current = false;
      setError(extractErrorMessage(err));
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (secondsLeft === null || !test || submittedRef.current) return;
    if (secondsLeft <= 0) {
      submitAnswers();
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft, test]);

  const handleSelectOption = (questionId, optionIdx) => {
    setSelected((prev) => {
      const next = { ...prev, [questionId]: optionIdx };
      const savedRaw = localStorage.getItem(storageKey);
      if (savedRaw) {
        try {
          const parsed = JSON.parse(savedRaw);
          localStorage.setItem(storageKey, JSON.stringify({ ...parsed, selected: next }));
        } catch {
          // ignore storage error
        }
      }
      return next;
    });
  };

  if (loading) return <Loader message="Preparing your test..." />;

  if (error && !test) {
    return (
      <div className="container" style={{ maxWidth: '760px' }}>
        <ErrorBanner message={error} />
        <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
          Go Back
        </button>
      </div>
    );
  }

  const answeredCount = test
    ? test.questions.filter((q) => selected[q._id] !== undefined).length
    : 0;

  return (
    <div className="container" style={{ maxWidth: '820px' }}>
      <ErrorBanner message={error} onClose={() => setError('')} />

      {test && (
        <>
          <div className="timer-bar">
            <div>
              <h1 style={{ fontSize: '1.25rem' }}>{test.title}</h1>
              <span className="subtitle">
                Answered {answeredCount} of {test.questions.length} questions
              </span>
            </div>
            <div className={`timer-clock ${secondsLeft !== null && secondsLeft <= 60 ? 'urgent' : ''}`}>
              Time Left: {secondsLeft !== null ? formatTime(secondsLeft) : '--:--'}
            </div>
          </div>

          {test.questions.map((q, qIdx) => (
            <div key={q._id} className="card" style={{ marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.05rem', marginBottom: '0.85rem' }}>
                {qIdx + 1}. {q.questionText}
              </h3>
              <div>
                {q.options.map((opt, oIdx) => {
                  const isSelected = selected[q._id] === oIdx;
                  return (
                    <label
                      key={oIdx}
                      className={`option-label ${isSelected ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name={`q-${q._id}`}
                        checked={isSelected}
                        onChange={() => handleSelectOption(q._id, oIdx)}
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => setConfirmOpen(true)}
            >
              {submitting ? 'Submitting...' : 'Submit Test'}
            </button>
          </div>
        </>
      )}

      <ConfirmModal
        isOpen={confirmOpen}
        title="Submit Test"
        message={`You have answered ${answeredCount} of ${test?.questions.length || 0} questions. Once submitted, you cannot retake this test.`}
        confirmText="Submit Now"
        onConfirm={submitAnswers}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

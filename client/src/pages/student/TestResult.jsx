import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';

export default function TestResult() {
  const { attemptId } = useParams();
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get(`/tests/attempts/${attemptId}`)
      .then((res) => setAttempt(res.data.attempt))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [attemptId]);

  if (loading) return <Loader message="Loading test result..." />;

  return (
    <div className="container" style={{ maxWidth: '820px' }}>
      <div className="page-header">
        <div>
          <h1>Test Result</h1>
          <p className="subtitle">
            {attempt?.test?.title} • {attempt?.course?.title}
          </p>
        </div>
        <Link to="/student/history" className="btn btn-secondary">
          View Test History
        </Link>
      </div>

      <ErrorBanner message={error} onClose={() => setError('')} />

      {attempt && (
        <>
          <div className="grid-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
            <div className="card stat-card">
              <span className="stat-label">Score</span>
              <span className="stat-value">
                {attempt.score} / {attempt.totalQuestions}
              </span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Percentage</span>
              <span className="stat-value">{attempt.percentage}%</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Submitted On</span>
              <span style={{ fontWeight: 600, fontSize: '1rem', marginTop: '0.35rem' }}>
                {new Date(attempt.submittedAt).toLocaleString()}
              </span>
            </div>
          </div>

          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Answer Breakdown</h2>

          {attempt.answers.map((ans, idx) => (
            <div key={ans.questionId} className="card" style={{ marginBottom: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.65rem' }}>
                <h3 style={{ fontSize: '1rem' }}>
                  {idx + 1}. {ans.questionText}
                </h3>
                <span className={`badge ${ans.isCorrect ? 'badge-active' : 'badge-danger'}`}>
                  {ans.isCorrect ? 'Correct' : 'Incorrect'}
                </span>
              </div>
              <div style={{ fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <div>
                  <strong>Your Answer:</strong>{' '}
                  {ans.selectedOptionIndex !== null && ans.options[ans.selectedOptionIndex] !== undefined
                    ? ans.options[ans.selectedOptionIndex]
                    : 'Not answered'}
                </div>
                {!ans.isCorrect && (
                  <div style={{ color: 'var(--success)' }}>
                    <strong>Correct Answer:</strong> {ans.options[ans.correctOptionIndex]}
                  </div>
                )}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';

export default function TestHistory() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/tests/attempts/my')
      .then((res) => setAttempts(res.data.attempts))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader message="Loading test history..." />;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Test History & Previous Results</h1>
          <p className="subtitle">Review your completed online tests and scores</p>
        </div>
        <Link to="/student/dashboard" className="btn btn-secondary">
          Back to Dashboard
        </Link>
      </div>

      <ErrorBanner message={error} onClose={() => setError('')} />

      <div className="card">
        {attempts.length === 0 ? (
          <p className="subtitle">You have not submitted any tests yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Test</th>
                  <th>Course</th>
                  <th>Score</th>
                  <th>Percentage</th>
                  <th>Submitted On</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a._id}>
                    <td style={{ fontWeight: 500 }}>{a.test?.title || 'Test'}</td>
                    <td>{a.course?.title || 'Course'}</td>
                    <td>
                      {a.score} / {a.totalQuestions}
                    </td>
                    <td>
                      <span className={`badge ${a.percentage >= 50 ? 'badge-active' : 'badge-danger'}`}>
                        {a.percentage}%
                      </span>
                    </td>
                    <td>{new Date(a.submittedAt).toLocaleString()}</td>
                    <td>
                      <Link to={`/student/results/${a._id}`} className="btn btn-sm btn-secondary">
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

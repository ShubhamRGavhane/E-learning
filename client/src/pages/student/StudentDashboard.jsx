import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiClient.get('/enrollments/my-courses'),
      apiClient.get('/tests/attempts/my'),
    ])
      .then(([coursesRes, attemptsRes]) => {
        setEnrolledCourses(coursesRes.data.courses);
        setAttempts(attemptsRes.data.attempts);
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader message="Loading your dashboard..." />;

  const avgScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length)
      : null;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Welcome, {user?.name}</h1>
          <p className="subtitle">Track your enrolled courses, learning progress, and test scores</p>
        </div>
        <Link to="/student/courses" className="btn btn-primary">
          Browse Courses
        </Link>
      </div>

      <ErrorBanner message={error} onClose={() => setError('')} />

      <div className="grid-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <div className="card stat-card">
          <span className="stat-label">Enrolled Courses</span>
          <span className="stat-value">{enrolledCourses.length}</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Tests Completed</span>
          <span className="stat-value">{attempts.length}</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Average Score</span>
          <span className="stat-value">{avgScore !== null ? `${avgScore}%` : 'N/A'}</span>
        </div>
      </div>

      <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>My Enrolled Courses & Progress</h2>

      {enrolledCourses.length === 0 ? (
        <div className="card">
          <p className="subtitle" style={{ marginBottom: '0.75rem' }}>
            You haven&apos;t enrolled in any courses yet.
          </p>
          <Link to="/student/courses" className="btn btn-primary">
            Explore Available Courses
          </Link>
        </div>
      ) : (
        <div className="grid-3">
          {enrolledCourses.map(({ enrollmentId, course, progress }) => (
            <div key={enrollmentId} className="card course-card">
              <img src={course.thumbnail} alt={course.title} className="course-thumb" />
              <div className="course-body">
                <h3 className="course-title">{course.title}</h3>
                <p className="course-desc">{course.description}</p>

                <div style={{ marginTop: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
                    <span>
                      Progress: {progress.completedTests}/{progress.totalTests} tests
                    </span>
                    <strong>{progress.progressPercentage}%</strong>
                  </div>
                  <div className="progress-bar-bg">
                    <div
                      className="progress-bar-fill"
                      style={{ width: `${progress.progressPercentage}%` }}
                    />
                  </div>
                  {progress.averageScore !== null && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                      Course Avg Score: {progress.averageScore}%
                    </div>
                  )}
                </div>

                <div className="course-actions">
                  <Link to={`/student/courses/${course._id}`} className="btn btn-sm btn-primary">
                    Open Course & Tests
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

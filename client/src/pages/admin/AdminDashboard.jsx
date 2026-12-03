import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader message="Loading admin dashboard..." />;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="subtitle">Platform overview, recent enrollments, and test activity</p>
        </div>
        <Link to="/admin/courses/new" className="btn btn-primary">
          + New Course
        </Link>
      </div>

      <ErrorBanner message={error} onClose={() => setError('')} />

      {data && (
        <>
          <div className="grid-4">
            <div className="card stat-card">
              <span className="stat-label">Total Students</span>
              <span className="stat-value">{data.stats.totalStudents}</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Total Courses</span>
              <span className="stat-value">{data.stats.totalCourses}</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Total Tests</span>
              <span className="stat-value">{data.stats.totalTests}</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Total Test Attempts</span>
              <span className="stat-value">{data.stats.totalAttempts}</span>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Recent Student Enrollments</h2>
              {data.recentEnrollments.length === 0 ? (
                <p className="subtitle">No enrollments yet.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Course</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentEnrollments.map((item) => (
                        <tr key={item._id}>
                          <td>
                            <div style={{ fontWeight: 500 }}>{item.student.name}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {item.student.email}
                            </div>
                          </td>
                          <td>{item.course.title}</td>
                          <td>{new Date(item.enrolledAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card">
              <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Recent Test Submissions</h2>
              {data.recentSubmissions.length === 0 ? (
                <p className="subtitle">No test submissions yet.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Test</th>
                        <th>Score</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentSubmissions.map((item) => (
                        <tr key={item._id}>
                          <td>{item.student.name}</td>
                          <td>
                            <div>{item.test.title}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {item.course.title}
                            </div>
                          </td>
                          <td>
                            <strong>
                              {item.score}/{item.totalQuestions}
                            </strong>{' '}
                            ({item.percentage}%)
                          </td>
                          <td>{new Date(item.submittedAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

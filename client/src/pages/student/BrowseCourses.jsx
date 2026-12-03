import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';

export default function BrowseCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [enrollingId, setEnrollingId] = useState('');

  useEffect(() => {
    apiClient
      .get('/courses')
      .then((res) => setCourses(res.data.courses))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleEnroll = async (courseId) => {
    setError('');
    setSuccessMsg('');
    setEnrollingId(courseId);
    try {
      await apiClient.post('/enrollments', { courseId });
      setCourses((prev) =>
        prev.map((c) => (c._id === courseId ? { ...c, isEnrolled: true } : c))
      );
      setSuccessMsg('Successfully enrolled! You can now access the course tests.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setEnrollingId('');
    }
  };

  if (loading) return <Loader message="Loading available courses..." />;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Available Courses</h1>
          <p className="subtitle">Browse active courses and enroll to start learning</p>
        </div>
      </div>

      <ErrorBanner message={error} onClose={() => setError('')} />
      {successMsg && (
        <div className="alert alert-success">
          <span>{successMsg}</span>
        </div>
      )}

      {courses.length === 0 ? (
        <div className="card">
          <p className="subtitle">No active courses are available right now.</p>
        </div>
      ) : (
        <div className="grid-3">
          {courses.map((course) => (
            <div key={course._id} className="card course-card">
              <img src={course.thumbnail} alt={course.title} className="course-thumb" />
              <div className="course-body">
                <h3 className="course-title">{course.title}</h3>
                <p className="course-desc">{course.description}</p>
                <div className="course-meta">
                  <span>{course.testCount || 0} Active Tests</span>
                  <span>{course.enrollmentCount || 0} Enrolled</span>
                </div>
                <div className="course-actions">
                  <Link to={`/student/courses/${course._id}`} className="btn btn-sm btn-secondary">
                    View Details
                  </Link>
                  {course.isEnrolled ? (
                    <span className="badge badge-active" style={{ alignSelf: 'center' }}>
                      Enrolled
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={enrollingId === course._id}
                      onClick={() => handleEnroll(course._id)}
                    >
                      {enrollingId === course._id ? 'Enrolling...' : 'Enroll Now'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';

export default function CourseDetails() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  const loadData = async () => {
    try {
      const courseRes = await apiClient.get(`/courses/${id}`);
      const c = courseRes.data.course;
      setCourse(c);

      if (c.isEnrolled) {
        const testsRes = await apiClient.get(`/tests/course/${id}`);
        setTests(testsRes.data.tests);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleEnroll = async () => {
    setEnrolling(true);
    setError('');
    try {
      await apiClient.post('/enrollments', { courseId: id });
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) return <Loader message="Loading course details..." />;

  return (
    <div className="container">
      <div className="page-header">
        <Link to="/student/courses" className="btn btn-secondary">
          ← Back to Courses
        </Link>
      </div>

      <ErrorBanner message={error} onClose={() => setError('')} />

      {course && (
        <>
          <div className="card" style={{ marginBottom: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem', alignItems: 'center' }}>
            <img
              src={course.thumbnail}
              alt={course.title}
              style={{ width: '100%', height: '220px', objectFit: 'cover', borderRadius: '8px' }}
            />
            <div>
              <h1 style={{ fontSize: '1.6rem', marginBottom: '0.5rem' }}>{course.title}</h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>{course.description}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                {course.isEnrolled ? (
                  <span className="badge badge-active">Enrolled</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={enrolling}
                    onClick={handleEnroll}
                  >
                    {enrolling ? 'Enrolling...' : 'Enroll in This Course'}
                  </button>
                )}
                <span className="subtitle">{course.enrollmentCount || 0} students enrolled</span>
              </div>
            </div>
          </div>

          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Course Online Tests</h2>

          {!course.isEnrolled ? (
            <div className="card">
              <p className="subtitle">Enroll in this course to view and attend its online tests.</p>
            </div>
          ) : tests.length === 0 ? (
            <div className="card">
              <p className="subtitle">No active tests are available for this course yet.</p>
            </div>
          ) : (
            <div className="grid-3">
              {tests.map((test) => (
                <div key={test._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <h3 style={{ fontSize: '1.08rem' }}>{test.title}</h3>
                  {test.description && <p className="subtitle">{test.description}</p>}
                  <div className="course-meta" style={{ paddingTop: 0 }}>
                    <span>{test.questionCount} Questions</span>
                    <span>{test.durationMinutes} Minutes</span>
                  </div>
                  <div className="course-actions">
                    {test.hasAttempted && test.attempt ? (
                      <Link
                        to={`/student/results/${test.attempt._id}`}
                        className="btn btn-sm btn-secondary"
                      >
                        Completed ({test.attempt.percentage}%) – View Result
                      </Link>
                    ) : (
                      <Link
                        to={`/student/tests/${test._id}`}
                        className="btn btn-sm btn-primary"
                      >
                        Start Test
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

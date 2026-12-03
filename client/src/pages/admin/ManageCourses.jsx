import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';
import ConfirmModal from '../../components/ConfirmModal';

export default function ManageCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCourses = async () => {
    try {
      const res = await apiClient.get('/courses');
      setCourses(res.data.courses);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const handleToggleStatus = async (course) => {
    const nextStatus = course.status === 'active' ? 'disabled' : 'active';
    try {
      await apiClient.patch(`/courses/${course._id}/status`, { status: nextStatus });
      setCourses((prev) =>
        prev.map((c) => (c._id === course._id ? { ...c, status: nextStatus } : c))
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(`/courses/${deleteTarget._id}`);
      setCourses((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setError(extractErrorMessage(err));
      setDeleteTarget(null);
    }
  };

  if (loading) return <Loader message="Loading courses..." />;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Manage Courses</h1>
          <p className="subtitle">Create, edit, enable/disable courses, and manage tests</p>
        </div>
        <Link to="/admin/courses/new" className="btn btn-primary">
          + Create Course
        </Link>
      </div>

      <ErrorBanner message={error} onClose={() => setError('')} />

      {courses.length === 0 ? (
        <div className="card">
          <p className="subtitle">No courses found. Create your first course to get started.</p>
        </div>
      ) : (
        <div className="grid-3">
          {courses.map((course) => (
            <div key={course._id} className="card course-card">
              <img src={course.thumbnail} alt={course.title} className="course-thumb" />
              <div className="course-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <h3 className="course-title">{course.title}</h3>
                  <span className={`badge ${course.status === 'active' ? 'badge-active' : 'badge-disabled'}`}>
                    {course.status}
                  </span>
                </div>
                <p className="course-desc">{course.description}</p>
                <div className="course-meta">
                  <span>{course.enrollmentCount || 0} Students</span>
                  <span>{course.testCount || 0} Tests</span>
                </div>
                <div className="course-actions">
                  <Link to={`/admin/courses/${course._id}/edit`} className="btn btn-sm btn-secondary">
                    Edit
                  </Link>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => handleToggleStatus(course)}
                  >
                    {course.status === 'active' ? 'Disable' : 'Enable'}
                  </button>
                  <Link to={`/admin/courses/${course._id}/students`} className="btn btn-sm btn-secondary">
                    Students
                  </Link>
                  <Link to={`/admin/courses/${course._id}/tests`} className="btn btn-sm btn-primary">
                    Tests
                  </Link>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => setDeleteTarget(course)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Course"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This will also remove all enrollments, tests, and attempts for this course.`}
        confirmText="Delete Course"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

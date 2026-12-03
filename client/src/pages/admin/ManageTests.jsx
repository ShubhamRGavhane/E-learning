import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';
import ConfirmModal from '../../components/ConfirmModal';

export default function ManageTests() {
  const { id: courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    apiClient
      .get(`/tests/course/${courseId}`)
      .then((res) => {
        setCourse(res.data.course);
        setTests(res.data.tests);
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [courseId]);

  const handleToggle = async (test) => {
    try {
      const res = await apiClient.patch(`/tests/${test._id}/status`, {
        isActive: !test.isActive,
      });
      setTests((prev) =>
        prev.map((t) => (t._id === test._id ? res.data.test : t))
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(`/tests/${deleteTarget._id}`);
      setTests((prev) => prev.filter((t) => t._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setError(extractErrorMessage(err));
      setDeleteTarget(null);
    }
  };

  if (loading) return <Loader message="Loading tests..." />;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Manage Online Tests</h1>
          <p className="subtitle">{course ? `Course: ${course.title}` : ''}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/admin/courses" className="btn btn-secondary">
            Back to Courses
          </Link>
          <Link to={`/admin/courses/${courseId}/tests/new`} className="btn btn-primary">
            + Create Test
          </Link>
        </div>
      </div>

      <ErrorBanner message={error} onClose={() => setError('')} />

      {tests.length === 0 ? (
        <div className="card">
          <p className="subtitle">No tests created for this course yet.</p>
        </div>
      ) : (
        <div className="grid-3">
          {tests.map((test) => (
            <div key={test._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                <h3 style={{ fontSize: '1.08rem' }}>{test.title}</h3>
                <span className={`badge ${test.isActive ? 'badge-active' : 'badge-disabled'}`}>
                  {test.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              {test.description && <p className="subtitle">{test.description}</p>}
              <div className="course-meta" style={{ paddingTop: 0 }}>
                <span>{test.questions?.length || 0} Questions</span>
                <span>{test.durationMinutes} Mins</span>
              </div>
              <div className="course-actions">
                <Link to={`/admin/tests/${test._id}/edit`} className="btn btn-sm btn-secondary">
                  Edit
                </Link>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => handleToggle(test)}
                >
                  {test.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => setDeleteTarget(test)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Test"
        message={`Delete "${deleteTarget?.title}" and all associated student attempts?`}
        confirmText="Delete Test"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

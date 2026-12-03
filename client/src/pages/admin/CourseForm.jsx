import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';

export default function CourseForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    thumbnail: '',
    status: 'active',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    apiClient
      .get(`/courses/${id}`)
      .then((res) => {
        const c = res.data.course;
        setForm({
          title: c.title || '',
          description: c.description || '',
          thumbnail: c.thumbnail || '',
          status: c.status || 'active',
        });
      })
      .catch((err) => setApiError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const validateForm = () => {
    const next = {};
    if (!form.title.trim()) next.title = 'Course title is required.';
    if (!form.description.trim()) next.description = 'Course description is required.';
    if (form.thumbnail.trim() && !/^https?:\/\/.+/.test(form.thumbnail.trim())) {
      next.thumbnail = 'Thumbnail must be a valid http:// or https:// URL.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        thumbnail: form.thumbnail.trim() || undefined,
        status: form.status,
      };
      if (isEdit) {
        await apiClient.put(`/courses/${id}`, payload);
      } else {
        await apiClient.post('/courses', payload);
      }
      navigate('/admin/courses');
    } catch (err) {
      setApiError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader message="Loading course..." />;

  return (
    <div className="container" style={{ maxWidth: '720px' }}>
      <div className="page-header">
        <h1>{isEdit ? 'Edit Course' : 'Create New Course'}</h1>
        <Link to="/admin/courses" className="btn btn-secondary">
          Back to Courses
        </Link>
      </div>

      <ErrorBanner message={apiError} onClose={() => setApiError('')} />

      <div className="card">
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="course-title">Course Title</label>
            <input
              id="course-title"
              type="text"
              className="form-control"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Full Stack MERN Development"
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="course-desc">Description</label>
            <textarea
              id="course-desc"
              rows={4}
              className="form-control"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe what students will learn..."
            />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="course-thumb">Thumbnail URL (optional)</label>
            <input
              id="course-thumb"
              type="url"
              className="form-control"
              value={form.thumbnail}
              onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
              placeholder="https://images.unsplash.com/..."
            />
            {errors.thumbnail && <span className="field-error">{errors.thumbnail}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="course-status">Status</label>
            <select
              id="course-status"
              className="form-control"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Update Course' : 'Create Course'}
          </button>
        </form>
      </div>
    </div>
  );
}

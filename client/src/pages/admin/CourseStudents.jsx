import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';

export default function CourseStudents() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get(`/courses/${id}/students`)
      .then((res) => {
        setCourse(res.data.course);
        setStudents(res.data.students);
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loader message="Loading enrolled students..." />;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Enrolled Students</h1>
          <p className="subtitle">{course ? `Course: ${course.title}` : ''}</p>
        </div>
        <Link to="/admin/courses" className="btn btn-secondary">
          Back to Courses
        </Link>
      </div>

      <ErrorBanner message={error} onClose={() => setError('')} />

      <div className="card">
        {students.length === 0 ? (
          <p className="subtitle">No students have enrolled in this course yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Enrolled On</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.enrollmentId}>
                    <td style={{ fontWeight: 500 }}>{s.name}</td>
                    <td>{s.email}</td>
                    <td>{new Date(s.enrolledAt).toLocaleDateString()}</td>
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

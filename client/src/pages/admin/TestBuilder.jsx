import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import apiClient, { extractErrorMessage } from '../../api/client';
import Loader from '../../components/Loader';
import ErrorBanner from '../../components/ErrorBanner';

const emptyQuestion = () => ({
  questionText: '',
  options: ['', ''],
  correctOptionIndex: 0,
});

export default function TestBuilder() {
  const { courseId, testId } = useParams();
  const isEdit = Boolean(testId);
  const navigate = useNavigate();

  const [resolvedCourseId, setResolvedCourseId] = useState(courseId || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [isActive, setIsActive] = useState(true);
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    apiClient
      .get(`/tests/${testId}`)
      .then((res) => {
        const t = res.data.test;
        setResolvedCourseId(t.course?._id || t.course);
        setTitle(t.title);
        setDescription(t.description || '');
        setDurationMinutes(t.durationMinutes);
        setIsActive(t.isActive);
        setQuestions(
          t.questions.map((q) => ({
            questionText: q.questionText,
            options: [...q.options],
            correctOptionIndex: q.correctOptionIndex,
          }))
        );
      })
      .catch((err) => setApiError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [isEdit, testId]);

  const updateQuestion = (qIdx, patch) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === qIdx ? { ...q, ...patch } : q))
    );
  };

  const updateOption = (qIdx, oIdx, value) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const options = q.options.map((opt, j) => (j === oIdx ? value : opt));
        return { ...q, options };
      })
    );
  };

  const addOption = (qIdx) => {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx && q.options.length < 6
          ? { ...q, options: [...q.options, ''] }
          : q
      )
    );
  };

  const removeOption = (qIdx, oIdx) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length <= 2) return q;
        const options = q.options.filter((_, j) => j !== oIdx);
        const correctOptionIndex =
          q.correctOptionIndex >= options.length ? 0 : q.correctOptionIndex;
        return { ...q, options, correctOptionIndex };
      })
    );
  };

  const validate = () => {
    if (!title.trim()) return 'Test title is required.';
    if (!Number(durationMinutes) || Number(durationMinutes) < 1) {
      return 'Duration must be at least 1 minute.';
    }
    if (questions.length === 0) return 'Add at least 1 question.';
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!q.questionText.trim()) return `Question ${i + 1} text is required.`;
      if (q.options.length < 2) return `Question ${i + 1} needs at least 2 options.`;
      if (q.options.some((o) => !o.trim())) {
        return `All options in Question ${i + 1} must be non-empty.`;
      }
      if (q.correctOptionIndex < 0 || q.correctOptionIndex >= q.options.length) {
        return `Select a valid correct answer for Question ${i + 1}.`;
      }
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErr = validate();
    if (validationErr) {
      setApiError(validationErr);
      return;
    }

    setApiError('');
    setSubmitting(true);
    try {
      const payload = {
        courseId: resolvedCourseId,
        title: title.trim(),
        description: description.trim(),
        durationMinutes: Number(durationMinutes),
        isActive,
        questions: questions.map((q) => ({
          questionText: q.questionText.trim(),
          options: q.options.map((o) => o.trim()),
          correctOptionIndex: Number(q.correctOptionIndex),
        })),
      };

      if (isEdit) {
        await apiClient.put(`/tests/${testId}`, payload);
      } else {
        await apiClient.post('/tests', payload);
      }
      navigate(`/admin/courses/${resolvedCourseId}/tests`);
    } catch (err) {
      setApiError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader message="Loading test..." />;

  return (
    <div className="container" style={{ maxWidth: '820px' }}>
      <div className="page-header">
        <h1>{isEdit ? 'Edit Online Test' : 'Create Online Test'}</h1>
        <Link
          to={resolvedCourseId ? `/admin/courses/${resolvedCourseId}/tests` : '/admin/courses'}
          className="btn btn-secondary"
        >
          Back to Tests
        </Link>
      </div>

      <ErrorBanner message={apiError} onClose={() => setApiError('')} />

      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <div className="form-group">
            <label htmlFor="test-title">Test Title</label>
            <input
              id="test-title"
              type="text"
              className="form-control"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Module 1 Quiz"
            />
          </div>

          <div className="form-group">
            <label htmlFor="test-desc">Description (optional)</label>
            <textarea
              id="test-desc"
              rows={2}
              className="form-control"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="test-duration">Duration (minutes)</label>
              <input
                id="test-duration"
                type="number"
                min="1"
                max="300"
                className="form-control"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="test-active">Status</label>
              <select
                id="test-active"
                className="form-control"
                value={isActive ? 'true' : 'false'}
                onChange={(e) => setIsActive(e.target.value === 'true')}
              >
                <option value="true">Active (Visible to Enrolled Students)</option>
                <option value="false">Inactive (Hidden)</option>
              </select>
            </div>
          </div>
        </div>

        {questions.map((q, qIdx) => (
          <div key={qIdx} className="card" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3>Question {qIdx + 1}</h3>
              {questions.length > 1 && (
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                >
                  Remove Question
                </button>
              )}
            </div>

            <div className="form-group">
              <label>Question Text</label>
              <input
                type="text"
                className="form-control"
                value={q.questionText}
                onChange={(e) => updateQuestion(qIdx, { questionText: e.target.value })}
                placeholder="Enter your multiple-choice question"
              />
            </div>

            <div className="form-group">
              <label>Answer Options (Select the radio button for the correct answer)</label>
              {q.options.map((opt, oIdx) => (
                <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <input
                    type="radio"
                    name={`correct-${qIdx}`}
                    checked={q.correctOptionIndex === oIdx}
                    onChange={() => updateQuestion(qIdx, { correctOptionIndex: oIdx })}
                    title="Mark as correct answer"
                  />
                  <input
                    type="text"
                    className="form-control"
                    value={opt}
                    onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                    placeholder={`Option ${oIdx + 1}`}
                  />
                  {q.options.length > 2 && (
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => removeOption(qIdx, oIdx)}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              {q.options.length < 6 && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => addOption(qIdx)}
                >
                  + Add Option
                </button>
              )}
            </div>
          </div>
        ))}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
          >
            + Add Another Question
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving Test...' : isEdit ? 'Update Test' : 'Save Test'}
          </button>
        </div>
      </form>
    </div>
  );
}

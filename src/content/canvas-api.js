(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});
  const { utils } = root;

  function isCanvasPage() {
    if (document.getElementById('application')?.classList.contains('ic-app')) return true;
    if (document.getElementById('DashboardCard_Container')) return true;
    if (document.querySelector('.ic-app-header, .ic-DashboardCard')) return true;
    const itunesMeta = document.querySelector('meta[name="apple-itunes-app"]');
    if (itunesMeta && /480883488/.test(itunesMeta.getAttribute('content') || '')) return true;
    return false;
  }

  function isDashboardPage() {
    if (document.getElementById('DashboardCard_Container')) return true;
    if (document.querySelector('.ic-DashboardCard')) return true;
    const pathname = window.location.pathname || '';
    return pathname === '/' || pathname === '/dashboard' || pathname === '/dashboard/';
  }

  /**
   * Read-only same-origin fetch of active student course scores for Champion Mastery badges.
   * Silently returns an empty Map if unavailable or restricted.
   */
  async function fetchCourseGrades() {
    const gradesMap = new Map();
    if (window.location.protocol !== 'https:' && window.location.protocol !== 'http:') {
      return gradesMap;
    }

    try {
      const res = await fetch(
        '/api/v1/users/self/courses?include[]=total_scores&enrollment_state[]=active&per_page=100',
        {
          method: 'GET',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' }
        }
      );
      if (!res.ok) return gradesMap;

      const rawText = await res.text();
      const courses = utils.parseCanvasJson(rawText);
      if (!Array.isArray(courses)) return gradesMap;

      for (const course of courses) {
        if (!course || course.id == null) continue;
        const enrollments = Array.isArray(course.enrollments) ? course.enrollments : [];
        const studentEnrollment =
          enrollments.find((e) => e.type === 'student' || e.role === 'StudentEnrollment') ||
          enrollments[0];

        if (!studentEnrollment) continue;

        const rawScore =
          studentEnrollment.computed_current_score ??
          studentEnrollment.calculated_current_score ??
          studentEnrollment.computed_final_score ??
          null;
        const rawGrade =
          studentEnrollment.computed_current_grade ??
          studentEnrollment.calculated_current_grade ??
          studentEnrollment.computed_final_grade ??
          null;

        const score = typeof rawScore === 'number' && Number.isFinite(rawScore) ? rawScore : null;
        const grade = typeof rawGrade === 'string' && rawGrade.trim() ? rawGrade.trim() : null;

        if (score !== null || grade !== null) {
          gradesMap.set(String(course.id), { score, grade });
        }
      }
    } catch {
      // Silently degrade when grades API is unavailable
    }

    return gradesMap;
  }

  root.canvasApi = {
    isCanvasPage,
    isDashboardPage,
    fetchCourseGrades
  };
})();

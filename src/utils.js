export const getGradePoints = (grade) => {
    const mapping = { 'A': 10, 'A-': 9, 'B': 8, 'B-': 7, 'C': 6, 'C-': 5, 'D': 4, 'F': 0 };
    return mapping[grade] || 0;
};

export const getCourseMetrics = (assessments) => {
    let gained = 0;
    let avgGained = 0;
    let totalWeightage = 0;
    let avgTotalWeightage = 0;
    assessments.forEach(a => {
        gained += (a.marks_obtained / a.max_marks) * a.weightage;
        totalWeightage += a.weightage;
        if (a.average_marks !== null && a.average_marks !== "") {
            avgGained += (a.average_marks / a.max_marks) * a.weightage;
            avgTotalWeightage += a.weightage;
        }
    });
    const lost = totalWeightage - gained;
    let deviation = 0;
    if (avgTotalWeightage > 0) {
        let gainedForAvg = 0;
        assessments.forEach(a => {
            if (a.average_marks !== null && a.average_marks !== "") {
                gainedForAvg += (a.marks_obtained / a.max_marks) * a.weightage;
            }
        });
        deviation = gainedForAvg - avgGained;
    }
    return { gained, lost, avgGained, deviation, totalWeightage };
};

export const getSemesterMetrics = (courses) => {
    let totalPoints = 0;
    let totalCredits = 0;
    courses.forEach(c => {
        if (c.grade) {
            const points = getGradePoints(c.grade);
            totalPoints += points * c.credits;
            totalCredits += c.credits;
        }
    });
    const sgpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : 0;
    return { sgpa, totalCredits };
};

export const getCGPAMetrics = (semesters) => {
    let totalPoints = 0;
    let totalCredits = 0;
    let earnedCredits = 0;
    semesters.forEach(s => {
        s.courses.forEach(c => {
            if (c.grade) {
                const points = getGradePoints(c.grade);
                totalPoints += points * c.credits;
                totalCredits += c.credits;
                // TODO: confirm F handling against IIIT-H rules. For now an F still
                // counts in the CGPA denominator (unchanged), but its credits are not "earned".
                if (c.grade !== 'F') earnedCredits += c.credits;
            }
        });
    });
    const cgpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : 0;
    return { cgpa, totalCredits, earnedCredits };
};

export const GRADES = ['A', 'A-', 'B', 'B-', 'C', 'C-', 'D', 'F'];

// CGPA if some ungraded courses got the given grades ({ [courseId]: grade }).
export const simulateCgpa = (semesters, overrides) => {
    let totalPts = 0;
    let totalCrs = 0;
    semesters.forEach(s => {
        (s.courses || []).forEach(c => {
            const grade = overrides[c.id] || c.grade;
            if (grade) {
                totalPts += getGradePoints(grade) * c.credits;
                totalCrs += c.credits;
            }
        });
    });
    return totalCrs > 0 ? (totalPts / totalCrs).toFixed(2) : null;
};

// "What do I need?": the average grade points that the ungraded courses in scope must
// reach for the CGPA to hit `target` once they are graded. Uses the same maths as
// getCGPAMetrics (F counts in the denominator).
//   upToIndex: only ungraded courses in semesters[0..upToIndex] count (CGPA at the end of
//              that semester); later ungraded courses are left out. Default: all semesters.
//   overrides: what-if grades ({ [courseId]: grade }) treated as if already graded.
export const requiredAverage = (semesters, target, { upToIndex = Infinity, overrides = {} } = {}) => {
    let points = 0;
    let gradedCredits = 0;
    let ungradedCredits = 0;
    semesters.forEach((s, i) => {
        (s.courses || []).forEach(c => {
            const credits = Number(c.credits) || 0;
            // What-if grades only count for courses inside the plan window.
            const grade = c.grade || (i <= upToIndex ? overrides[c.id] : null);
            if (grade) {
                points += getGradePoints(grade) * credits;
                gradedCredits += credits;
            } else if (i <= upToIndex) {
                ungradedCredits += credits;
            }
        });
    });
    if (ungradedCredits <= 0) {
        return { ungradedCredits: 0, required: null, status: 'no-ungraded' };
    }
    const required = (target * (gradedCredits + ungradedCredits) - points) / ungradedCredits;
    let status = 'possible';
    if (required <= 0) status = 'already';
    else if (required > 10 + 1e-9) status = 'impossible';
    return { ungradedCredits, required, status, grade: status === 'possible' ? gradeForPoints(required) : null };
};

// Index of the semester to plan for by default: the chosen current semester if it still
// has ungraded courses, otherwise the first semester that has any. -1 if none.
export const defaultPlanIndex = (semesters, currentName) => {
    const hasUngraded = (s) => (s.courses || []).some(c => !c.grade);
    const cur = semesters.findIndex(s => s.name === currentName);
    if (cur >= 0 && hasUngraded(semesters[cur])) return cur;
    return semesters.findIndex(hasUngraded);
};

// Lowest letter grade whose points reach `points` (null if none).
export const gradeForPoints = (points) => {
    const reaching = GRADES.filter(g => getGradePoints(g) >= points - 1e-9);
    return reaching.length ? reaching[reaching.length - 1] : null;
};

// Weightage not yet used by a course's assessments (ignoring the one being edited).
export const weightageLeft = (assessments, editingId = null) => {
    const used = (assessments || []).reduce((sum, a) => (a.id === editingId ? sum : sum + (Number(a.weightage) || 0)), 0);
    return Math.max(0, Math.round((100 - used) * 100) / 100);
};

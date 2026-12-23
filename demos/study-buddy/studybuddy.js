// Matching, groups and saved data, with no page code, so they can be tested on their own.
(function (root) {
    const COURSES = ['Programming', 'Mathematics', 'Engineering', 'Science', 'Business'];
    const LEVELS = ['High School', 'College', 'University', 'Graduate'];
    const STYLES = ['Visual', 'Auditory', 'Kinesthetic'];
    const TIMES = ['Morning', 'Afternoon', 'Evening', 'Weekend'];
    const MAX_NAME = 40;
    const MAX_MESSAGE = 500;

    const student = (id, firstName, lastName, course, level, learningStyle, availability) =>
        ({ id, firstName, lastName, course, level, learningStyle, availability });

    // Invented people, so the demo has someone to match with
    const STUDENTS = [
        student('s1', 'Maya', 'Chen', 'Programming', 'College', 'Visual', ['Evening', 'Weekend']),
        student('s2', 'Omar', 'Haddad', 'Programming', 'University', 'Kinesthetic', ['Morning', 'Evening']),
        student('s3', 'Lucie', 'Tremblay', 'Mathematics', 'University', 'Visual', ['Afternoon', 'Weekend']),
        student('s4', 'Kwame', 'Mensah', 'Mathematics', 'College', 'Auditory', ['Morning', 'Afternoon']),
        student('s5', 'Priya', 'Nair', 'Engineering', 'University', 'Kinesthetic', ['Evening']),
        student('s6', 'Tom', 'Kowalski', 'Engineering', 'Graduate', 'Visual', ['Weekend']),
        student('s7', 'Aisha', 'Diallo', 'Science', 'College', 'Visual', ['Morning', 'Weekend']),
        student('s8', 'Jonas', 'Berg', 'Science', 'High School', 'Auditory', ['Afternoon', 'Evening']),
        student('s9', 'Sofia', 'Rossi', 'Business', 'University', 'Auditory', ['Morning', 'Evening']),
        student('s10', 'Daniel', 'Okoye', 'Business', 'College', 'Kinesthetic', ['Afternoon', 'Weekend'])
    ];

    const GROUPS = [
        { id: 'g1', name: 'Code & Coffee', course: 'Programming', time: 'Weekend', capacity: 5, others: 3, joined: false },
        { id: 'g2', name: 'Proofs Before Bed', course: 'Mathematics', time: 'Evening', capacity: 4, others: 2, joined: false },
        { id: 'g3', name: 'Lab Report Club', course: 'Science', time: 'Afternoon', capacity: 3, others: 3, joined: false }
    ];

    // Out of 100. The same course and a shared free time matter most:
    // without them, two people have nothing to study or no time to do it.
    function score(me, other) {
        const sharedTimes = me.availability.filter((time) => other.availability.includes(time));
        const reasons = [];
        let points = 0;
        if (me.course === other.course) {
            points += 50;
            reasons.push(`Both study ${me.course}`);
        }
        if (sharedTimes.length) {
            points += 30;
            reasons.push(`Both free: ${sharedTimes.join(', ')}`);
        }
        if (me.level === other.level) {
            points += 10;
            reasons.push(`Both at ${me.level} level`);
        }
        if (me.learningStyle === other.learningStyle) {
            points += 10;
            reasons.push(`Both ${me.learningStyle.toLowerCase()} learners`);
        }
        return { points, reasons };
    }

    function findMatches(me, students = STUDENTS, minimum = 30) {
        return students
            .map((other) => ({ student: other, ...score(me, other) }))
            .filter((match) => match.points >= minimum)
            .sort((a, b) => b.points - a.points || a.student.firstName.localeCompare(b.student.firstName));
    }

    const clean = (value, limit) => String(value ?? '').trim().replace(/\s+/g, ' ').slice(0, limit);

    // Returns { profile } or { errors }, with one message for each field that needs fixing
    function checkProfile(data) {
        const availability = Array.isArray(data?.availability)
            ? TIMES.filter((time) => data.availability.includes(time)) : [];
        const profile = {
            firstName: clean(data?.firstName, MAX_NAME),
            lastName: clean(data?.lastName, MAX_NAME),
            course: data?.course,
            level: data?.level,
            learningStyle: data?.learningStyle,
            availability
        };
        const errors = {};
        if (!profile.firstName) errors.firstName = 'Enter your first name';
        if (!profile.lastName) errors.lastName = 'Enter your last name';
        if (!COURSES.includes(profile.course)) errors.course = 'Choose a course';
        if (!LEVELS.includes(profile.level)) errors.level = 'Choose a level';
        if (!STYLES.includes(profile.learningStyle)) errors.learningStyle = 'Choose a learning style';
        if (!availability.length) errors.availability = 'Choose at least one time';
        return Object.keys(errors).length ? { errors } : { profile };
    }

    const memberCount = (group) => group.others + (group.joined ? 1 : 0);
    const isFull = (group) => memberCount(group) >= group.capacity;

    function toggleGroup(groups, id) {
        return groups.map((group) => {
            if (group.id !== id || (!group.joined && isFull(group))) return group;
            return { ...group, joined: !group.joined };
        });
    }

    function createGroup(groups, { name, course, time, capacity }, id = `own-${Date.now()}`) {
        const cleanName = clean(name, MAX_NAME);
        const size = Number(capacity);
        if (cleanName.length < 3) return { error: 'The name needs at least 3 characters' };
        if (!COURSES.includes(course)) return { error: 'Choose a course' };
        if (!TIMES.includes(time)) return { error: 'Choose a time' };
        if (!Number.isInteger(size) || size < 2 || size > 10) return { error: 'A group has 2 to 10 people' };
        if (groups.some((group) => group.name.toLowerCase() === cleanName.toLowerCase())) {
            return { error: 'There is already a group with that name' };
        }
        const group = { id, name: cleanName, course, time, capacity: size, others: 0, joined: true, own: true };
        return { groups: [group, ...groups] };
    }

    // Saved data may be missing, old or damaged, so check it before using it
    function parse(text) {
        try {
            return JSON.parse(text);
        } catch {
            return null;
        }
    }

    const readProfile = (text) => checkProfile(parse(text)).profile || null;

    function readGroups(text) {
        const saved = parse(text);
        const valid = Array.isArray(saved) && saved.every((group) => group && typeof group.id === 'string'
            && typeof group.name === 'string' && COURSES.includes(group.course) && TIMES.includes(group.time)
            && Number.isInteger(group.capacity) && Number.isInteger(group.others));
        return valid ? saved : GROUPS;
    }

    function readMessages(text) {
        const saved = parse(text);
        if (!Array.isArray(saved)) return [];
        return saved.filter((message) => message && typeof message.text === 'string'
            && ['sent', 'received'].includes(message.type) && !Number.isNaN(Date.parse(message.at)));
    }

    const StudyBuddy = {
        COURSES, GROUPS, LEVELS, MAX_MESSAGE, STUDENTS, STYLES, TIMES,
        checkProfile, createGroup, findMatches, isFull, memberCount,
        readGroups, readMessages, readProfile, score, toggleGroup
    };
    if (typeof module !== 'undefined') module.exports = StudyBuddy;
    else root.StudyBuddy = StudyBuddy;
})(typeof self !== 'undefined' ? self : this);

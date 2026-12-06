import {TeacherCourse} from './lms-course-validate';

export function exportUnrealPractice(payload: unknown) {
  const parsed = TeacherCourse.safeParse(payload);
  if (!parsed.success) return null;

  const course = parsed.data;
  const modules = course.modules.map(module => ({
    title: module.title,
    lesson: {
      ...module.lesson,
      activities: [
        ...module.flashcards.map(card => ({
          type: 'card' as const,
          prompt: card.front,
          answer: card.back,
        })),
        ...module.practice.flatMap(question => {
          const answer = question.choices[question.correctIndex];
          const choices = new Map<string, string>();
          for (const choice of question.choices) {
            const key = choice.toLowerCase();
            if (!choices.has(key) || choice === answer) choices.set(key, choice);
          }
          const options = [...choices.values()];
          if (options.length < 2) return [];
          return [{
            type: 'choice' as const,
            prompt: question.prompt,
            options,
            answer,
            ...(question.explanation ? {explanation: question.explanation} : {}),
          }];
        }),
      ],
    },
  }));

  return {
    courses: [{
      curriculum: {
        kind: course.kind,
        version: course.version,
        id: course.id,
        title: course.title,
        published: course.published,
        modules,
      },
    }],
  };
}

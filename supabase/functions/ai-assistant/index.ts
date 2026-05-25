import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { method } = req;
    const url = new URL(req.url);

    // Get the action from query params or body
    let action = url.searchParams.get('action');
    let body: any = {};

    if (req.method === 'POST') {
      body = await req.json();
      action = action || body.action;
    }

    // Route based on action
    switch (action) {
      case 'resume-analysis':
        return handleResumeAnalysis(body);
      case 'job-match':
        return handleJobMatch(body);
      case 'chat':
        return handleChat(body);
      case 'interview-questions':
        return handleInterviewQuestions(body);
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
    }
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

// Resume Analysis
async function handleResumeAnalysis(body: any) {
  const { resume_text, skills, experience, education } = body;

  const skillCount = Array.isArray(skills) ? skills.length : 0;
  const experienceCount = Array.isArray(experience) ? experience.length : 0;
  const educationCount = Array.isArray(education) ? education.length : 0;
  const hasResumeText = typeof resume_text === 'string' && resume_text.trim().length > 0;
  const score = Math.min(100, (hasResumeText ? 35 : 0) + Math.min(skillCount * 8, 30) + Math.min(experienceCount * 15, 25) + Math.min(educationCount * 10, 10));

  const analysis = {
    score,
    ats_score: Math.min(100, score + (hasResumeText ? 5 : 0)),
    strengths: [
      ...(skillCount > 0 ? ['Skills are listed on the profile'] : []),
      ...(experienceCount > 0 ? ['Experience history is present'] : []),
      ...(educationCount > 0 ? ['Education history is present'] : []),
    ],
    improvements: [
      ...(skillCount === 0 ? ['Add skills to improve matching'] : []),
      ...(experienceCount === 0 ? ['Add work experience'] : []),
      ...(educationCount === 0 ? ['Add education details'] : []),
      ...(!hasResumeText ? ['Upload or paste resume text for analysis'] : []),
    ],
    missing_skills: [],
    recommendations: [
      'Consider adding a professional summary at the top',
      'Use more action verbs like "Led", "Implemented", "Achieved"',
      'Tailor your resume for each job application',
    ],
  };

  return new Response(
    JSON.stringify({ success: true, analysis }),
    {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  );
}

// Job Match
async function handleJobMatch(body: any) {
  const { user_skills, job_requirements, user_experience, required_experience } = body;

  const userSkills = user_skills || [];
  const requiredSkills = job_requirements || [];

  let matchingSkills = 0;
  for (const skill of requiredSkills) {
    if (userSkills.some((s: string) => s.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(s.toLowerCase()))) {
      matchingSkills++;
    }
  }

  const skillScore = requiredSkills.length > 0 ? (matchingSkills / requiredSkills.length) * 100 : 0;
  const expScore = required_experience && user_experience ? Math.min(100, (user_experience / required_experience) * 100) : 0;
  const overallScore = Math.round((skillScore * 0.7 + expScore * 0.3));

  const match = {
    score: Math.max(0, Math.min(100, overallScore)),
    matching_skills: requiredSkills.filter((skill: string) =>
      userSkills.some((s: string) =>
        s.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(s.toLowerCase())
      )
    ),
    missing_skills: requiredSkills.filter((skill: string) =>
      !userSkills.some((s: string) =>
        s.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(s.toLowerCase())
      )
    ),
    recommendations: [
      'Highlight your experience with the missing skills in your cover letter',
      'Consider taking online courses to fill skill gaps',
      'Emphasize transferable skills from your background',
    ],
  };

  return new Response(
    JSON.stringify({ success: true, match }),
    {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  );
}

// AI Chat Assistant
async function handleChat(body: any) {
  const { message, context, user_profile } = body;

  const responses: Record<string, string[]> = {
    skills: [
      "Based on your skills profile, I'd recommend focusing on roles that leverage your strengths.",
      "Your skills are in high demand! Consider adding more specific technologies to stand out.",
      "Many employers are looking for candidates with your skill set.",
    ],
    resume: [
      "To improve your resume, start by adding quantifiable achievements.",
      "Consider tailoring it more for each application by matching keywords from the job description.",
      "I recommend adding a professional summary at the top.",
    ],
    interview: [
      "For interview preparation, I recommend practicing the STAR method.",
      "Common questions include: 'Tell me about a challenging project'.",
      "Research the company thoroughly and prepare thoughtful questions.",
    ],
    jobs: [
      "I found several roles that match your profile.",
      "Based on your experience, I'd recommend looking at mid-to-senior level positions.",
      "Consider broadening your search to include similar roles.",
    ],
    default: [
      "I'm here to help! Ask me about improving your resume, finding matching jobs, or preparing for interviews.",
      "I can assist with resume analysis, job matching, and interview preparation.",
      "What would you like to explore?",
    ],
  };

  let category = 'default';
  const msgLower = message?.toLowerCase() || '';

  if (msgLower.includes('skill') || msgLower.includes('ability')) {
    category = 'skills';
  } else if (msgLower.includes('resume') || msgLower.includes('cv')) {
    category = 'resume';
  } else if (msgLower.includes('interview') || msgLower.includes('prepare')) {
    category = 'interview';
  } else if (msgLower.includes('job') || msgLower.includes('role') || msgLower.includes('position')) {
    category = 'jobs';
  }

  const response = responses[category][0];

  return new Response(
    JSON.stringify({
      success: true,
      response,
      suggestions: [
        'Show me matching jobs',
        'Improve my resume',
        'Interview tips',
        'Analyze my skills',
      ],
    }),
    {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  );
}

// Interview Questions Generator
async function handleInterviewQuestions(body: any) {
  const { job_title, skills, experience_level } = body;

  const questions = {
    technical: [
      `Explain your experience with ${skills?.[0] || 'your main technology'}`,
      `How would you handle a critical bug in production?`,
      `Describe a challenging technical problem you solved recently`,
      `What's your approach to code review and quality assurance?`,
      `How do you stay updated with the latest in your field?`,
    ],
    behavioral: [
      'Tell me about a time you had to work with a difficult team member',
      'Describe a project where you had to learn something new quickly',
      'How do you handle tight deadlines and pressure?',
      'Give an example of when you showed leadership',
      'Tell me about a mistake you made and how you handled it',
    ],
    role_specific: [
      `Why are you interested in this ${job_title || 'role'}?`,
      `What makes you the best candidate for this position?`,
      `Where do you see yourself in 5 years?`,
      `What do you know about our company?`,
      `Do you have any questions for us?`,
    ],
  };

  return new Response(
    JSON.stringify({
      success: true,
      questions,
      tips: [
        'Use the STAR method to structure your answers',
        'Research the company and role thoroughly',
        'Prepare specific examples from your experience',
        'Practice with real interview questions for this role',
        'Prepare thoughtful questions to ask the interviewer',
      ],
    }),
    {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  );
}

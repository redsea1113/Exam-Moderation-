import { GoogleGenAI, Type } from '@google/genai';
import type { UploadedFile, ModerationResultData, Course, Exam, AssessmentItem } from '../types';

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });
};

const buildModerationPrompt = (
    clos: string, 
    hasAssessmentSpec: boolean, 
    hasContent: boolean,
    examDetails: { name: string, teacherName: string, semester: string, crn: string },
    linkedAssessment: AssessmentItem | null
) => {
  const contentChunk = hasContent ? "one or more course content files, " : "";
  const intro = hasAssessmentSpec
    ? `You will be provided with a course description (PDF), ${contentChunk}an assessment specification document (CSV), an exam paper (PDF), and a text list of the Course Learning Outcomes (CLOs).`
    : `You will be provided with PDF documents for a course description, ${contentChunk}an exam paper, and a text list of the Course Learning Outcomes (CLOs).`;

  let task: string;
  let validitySpec: string;

  if (linkedAssessment) {
    const details = [
        `- Name: ${linkedAssessment.name || 'N/A'}`,
        `- Type: ${linkedAssessment.type || 'N/A'}`,
        `- Weight: ${linkedAssessment.weight || 'N/A'}`,
        `- Cognitive Complexity: ${linkedAssessment.cognitiveComplexity || 'N/A'}`,
        `- Item Type: ${linkedAssessment.itemType || 'N/A'}`,
        `- Item Count: ${linkedAssessment.itemCount ?? 'N/A'}`,
        `- Duration: ${linkedAssessment.duration || 'N/A'}`,
        `- Mark Allocation: ${linkedAssessment.markAllocation || 'N/A'}`,
    ].join('\n');
    
    task = `Your task is to moderate the exam paper against these materials. This exam is specifically linked to an entry in the assessment specification. You MUST strictly evaluate the exam paper against the criteria provided below.`;
    validitySpec = `1. Adhere to the linked ASD specifications below. Critically evaluate if the exam paper conforms to EACH of these specifications.
---
LINKED ASSESSMENT DETAILS
${details}
---`;
  } else if (hasAssessmentSpec) {
    task = `Your task is to moderate the exam paper against these materials using the following Pre-Moderation Checklist. The assessment specification document is the primary source of truth for all assessment design (ASD) criteria.`;
    validitySpec = `1. Adhere to ASD specifications provided in the 'assessment specification document' [Cognitive Complexity, Weight (% of Instruments), Item Type, number of Items, Exam duration, Mark Allocation]. Critically evaluate if the exam paper conforms to these specifications.`;
  } else {
    task = `Your task is to moderate the exam paper against these materials using the following Pre-Moderation Checklist:`;
    validitySpec = `1. Adhere to ASD specifications [Cognitive Complexity, Weight (% of Instruments), Item Type, number of Items, Exam duration, Mark Allocation]. (Assume standard specifications if not provided).`;
  }
    
  const examDetailsText = `The exam paper is titled "${examDetails.name}". Additional details are:
- Teacher Name: ${examDetails.teacherName || 'Not provided'}
- Semester: ${examDetails.semester || 'Not provided'}
- CRN: ${examDetails.crn || 'Not provided'}
`;

  return `You are an expert academic quality assurance officer specializing in curriculum design and assessment moderation.

${intro}

${examDetailsText}

The provided CLOs are:
---
${clos}
---

${task}

---
### Pre-Moderation Checklist

**Category: Validity**
${validitySpec}
2. The Answer Key/Rubric are available, clear, valid and includes detailed grade allocation.
3. MCQ options contain a key and plausible distractors.
4. There should be no identical questions, and no over-assessed concepts.
5. The assessment should reflect the course's challenging level and align with the provided course materials (description and content files if available).

**Category: Language**
6. Questions and instructions are simple, clear, grammatically sound, and free of nonfunctional material and extraneous clues.

**Category: Availability & Formatting**
7. All documents and information are using the appropriate templates. No missing data/information/instructions (e.g. Supplementary documents). Images must be clear (e.g. no fuzzy/chopped graphs, etc.). The space provided must correspond to the expected response of each question.

**Category: Other**
8. Other issues such as wrong exam, answer key in question paper etc.
---

First, provide a JSON object with a quantitative analysis of the exam based on the checklist. The JSON object MUST follow this exact structure, with scores as numbers between 0 and 100:
\`\`\`json
{
  "scores": {
    "overallScore": 85,
    "validity": 90,
    "language": 80,
    "formatting": 95,
    "cloCoverage": 75
  }
}
\`\`\`

After the JSON object, separated by "---", provide a detailed moderation report.
IMPORTANT: The report MUST NOT use any Markdown formatting (no bold '**', italics '_', lists '-', or tables '|'). Use simple paragraph formatting only.

The report MUST be structured with the following uppercase section titles:

MODERATION DETAILS
List the Exam Title, Teacher Name, Semester, and CRN from the details provided above. Each item should be on its own line.

OVERALL SUMMARY
A brief overview of the exam's quality and its alignment with the course materials and CLOs.

VALIDITY
Provide detailed analysis covering: ASD Specifications, Answer Key/Rubric, Question Design, Challenge Level, and Content Alignment.

CLO COVERAGE ANALYSIS
A detailed paragraph-based analysis showing which CLOs are covered by which questions. Identify any CLOs that are not assessed and any questions that do not map to a CLO. DO NOT use a table or a list.

LANGUAGE
Detailed feedback on the clarity, grammar, and simplicity of questions and instructions.

AVAILABILITY & FORMATTING
Comments on template usage, clarity of images, layout, and completeness of information.

OTHER ISSUES
Note any other critical issues found.

RECOMMENDATIONS FOR IMPROVEMENT
Suggest specific, actionable changes to enhance the exam's quality, validity, and fairness, referencing the points above.
`;
};

const buildCLOExtractionPrompt = () => {
  return `You are an expert in academic curriculum design. You will be provided with a PDF document containing a course description or syllabus. 
Your task is to carefully read the document and extract the Course Learning Outcomes (CLOs).
List only the CLOs, each on a new line starting with a dash. Do not include any other text, headings, or explanations.

Example output:
- Define the core principles of quantum mechanics.
- Apply Schrödinger's equation to simple one-dimensional systems.
- Analyze the atomic structure of multi-electron atoms.`;
};

const buildAssessmentExtractionPrompt = () => {
  return `You are an expert in parsing academic documents. You will be provided with a CSV file containing assessment specifications.
Your task is to extract the details for each assessment instrument listed in the file.
From the CSV, identify and extract the following information for each assessment:
- The name or title of the assessment.
- The type of assessment (e.g., Midterm Exam, Final Exam, Project, Quiz).
- The weight of the assessment towards the final grade (e.g., "20%", "30%").
- The cognitive complexity level (e.g., "Remembering", "Applying", "Analyzing").
- The type of items in the assessment (e.g., "MCQ", "Essay", "Problem Solving").
- The number of items or questions.
- The duration of the assessment (e.g., "2 hours", "90 minutes").
- The total mark allocation.

Return the data as a JSON array. Each object in the array should represent one assessment instrument.`;
};


export const moderateExamWithGemini = async (
  exam: Exam,
  course: Course
): Promise<ModerationResultData> => {
  if (!process.env.API_KEY) throw new Error("API_KEY environment variable not set");
  if (!course.description || !course.clos) throw new Error("Course materials are incomplete.");

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const contentFileObjects = course.content.map(contentFile => ({ file: contentFile.file }));

  const filesToProcess = [
    { file: course.description.file },
    ...contentFileObjects,
    { file: exam.file.file },
  ];

  if (course.assessmentSpec) {
    filesToProcess.unshift({ file: course.assessmentSpec.file });
  }

  const fileParts = await Promise.all(
    filesToProcess.map(async ({ file }) => {
      const base64Data = await fileToBase64(file);
      return {
        inlineData: { mimeType: file.type || 'application/octet-stream', data: base64Data },
      };
    })
  );

  let closForPrompt: string;
  if (exam.coveredClos && exam.coveredClos.length > 0) {
    closForPrompt = exam.coveredClos.map(clo => `- ${clo}`).join('\n');
  } else {
    closForPrompt = 'No Course Learning Outcomes have been selected for moderation for this specific exam.';
  }

  const examDetails = {
    name: exam.name,
    teacherName: exam.teacherName,
    semester: exam.semester,
    crn: exam.crn,
  };
  
  const linkedAssessment = course.assessments?.find(a => a.name === exam.linkedAssessmentName) || null;

  const prompt = buildModerationPrompt(closForPrompt, !!course.assessmentSpec, course.content.length > 0, examDetails, linkedAssessment);
  
  const contents = [{ parts: [{ text: prompt }, ...fileParts] }];

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: contents,
  });

  const responseText = response.text;
  const parts = responseText.split('---');
  
  if (parts.length < 2 || !responseText.includes('"scores":')) {
    throw new Error("AI response did not follow the expected format of JSON --- report.");
  }
  
  let jsonPart = parts[0];
  const reportPart = parts.slice(1).join('---').trim();
  
  const jsonMatch = jsonPart.match(/```json\s*([\s\S]*?)\s*```/);
  if (jsonMatch && jsonMatch[1]) {
    jsonPart = jsonMatch[1];
  } else {
    jsonPart = jsonPart.substring(jsonPart.indexOf('{'), jsonPart.lastIndexOf('}') + 1);
  }

  try {
    const parsedJson = JSON.parse(jsonPart);
    if (!parsedJson.scores) throw new Error("JSON response from Gemini API is missing 'scores' key.");
    return { scores: parsedJson.scores, report: reportPart };
  } catch (e) {
    console.error("Failed to parse JSON from Gemini response:", e, "JSON part:", jsonPart);
    throw new Error("Failed to parse the scores from the AI response.");
  }
};


export const extractCLOsWithGemini = async (descriptionFile: UploadedFile): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const base64Data = await fileToBase64(descriptionFile.file);
  const filePart = {
    inlineData: { mimeType: descriptionFile.file.type || 'application/pdf', data: base64Data },
  };

  const prompt = buildCLOExtractionPrompt();
  const contents = [{ parts: [{ text: prompt }, filePart] }];

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: contents,
  });

  return response.text.trim();
};

export const extractAssessmentsWithGemini = async (assessmentSpecFile: UploadedFile): Promise<AssessmentItem[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Data = await fileToBase64(assessmentSpecFile.file);

  const filePart = {
    inlineData: { mimeType: 'text/csv', data: base64Data },
  };

  const prompt = buildAssessmentExtractionPrompt();
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ parts: [{ text: prompt }, filePart] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "Name/title of the assessment." },
            type: { type: Type.STRING, description: "Type of assessment (e.g., Midterm Exam, Final Exam, Project)." },
            weight: { type: Type.STRING, description: "Weight towards final grade (e.g., '20%')." },
            cognitiveComplexity: { type: Type.STRING, description: "Cognitive complexity level (e.g., 'Applying')." },
            itemType: { type: Type.STRING, description: "Type of items (e.g., 'MCQ', 'Essay')." },
            itemCount: { type: Type.INTEGER, description: "Number of items/questions." },
            duration: { type: Type.STRING, description: "Duration of the assessment (e.g., '2 hours')." },
            markAllocation: { type: Type.STRING, description: "Total marks allocated (e.g., '100')." },
          },
          required: ["name", "type", "weight"]
        },
      },
    },
  });
  
  try {
    const jsonStr = response.text.trim();
    const parsedJson = JSON.parse(jsonStr);
    return parsedJson as AssessmentItem[];
  } catch (e) {
    console.error("Failed to parse JSON from Gemini assessment extraction:", e, "Response text:", response.text);
    throw new Error("Failed to parse assessment details from the AI response.");
  }
};

const buildNewVersionPrompt = (moderationReport: string) => {
  return `You are an expert academic quality assurance officer and curriculum designer.
You will be provided with an exam paper (as a file) and a detailed moderation report containing recommendations for improvement.

Your task is to meticulously revise and rewrite the original exam paper to address all the points and suggestions mentioned in the moderation report.
The moderation report is provided below:
---
MODERATION REPORT:
${moderationReport}
---

Produce a new, improved version of the exam. The new version should be a complete exam paper, ready to be given to students.
Ensure the formatting is clear and easy to read. Use standard headings for sections like "Section A: Multiple Choice", "Question 1", etc.

IMPORTANT: Output ONLY the full text content of the revised exam paper. The output must be plain text. Do not use any Markdown formatting (e.g., no '**', '_', '#', '-', lists, or tables). Do not include any introductory phrases, summaries of changes, or any text other than the exam content itself.
`;
};

export const generateNewExamVersion = async (examFile: UploadedFile, moderationReport: string): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API_KEY environment variable not set");

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const filePart = {
    inlineData: {
      mimeType: examFile.file.type || 'application/pdf',
      data: await fileToBase64(examFile.file),
    },
  };

  const prompt = buildNewVersionPrompt(moderationReport);

  const contents = [{ parts: [{ text: prompt }, filePart] }];

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro', // Using pro for a more complex rewrite task
    contents: contents,
  });

  return response.text.trim();
};
const R = (t, u, ty) => ({ t, u, ty });

export const ROADMAPS = [
  {
    id: 'web',
    name: 'Web Development',
    short: 'Web',
    tag: 'From first page to production app.',
    desc: 'Learn how the web works, build interfaces with HTML, CSS, JavaScript and React, then add a backend, a database and a live deployment.',
    stages: [
      {
        t: 'Web fundamentals',
        focus: 'HTML, CSS and how the web works',
        m: [
          'Write a semantic HTML page with headings, lists, links and images',
          'Style it with CSS, including Flexbox and a responsive layout',
          'Explain what happens between typing a URL and seeing a page',
        ],
        r: [
          R('MDN: Learn web development', 'https://developer.mozilla.org/en-US/docs/Learn_web_development', 'Docs'),
          R('web.dev: Learn HTML', 'https://web.dev/learn/html', 'Tutorial'),
          R('web.dev: Learn CSS', 'https://web.dev/learn/css', 'Tutorial'),
          R('Flexbox Froggy', 'https://flexboxfroggy.com/', 'Interactive'),
        ],
        tools: ['VS Code', 'Chrome DevTools', 'Git and GitHub', 'AI coding assistant'],
        p: {
          t: 'Personal portfolio website',
          d: 'A responsive one-page site that introduces you, lists what you are learning and links to your work.',
          diff: 'Beginner',
          skills: ['Semantic HTML', 'CSS layout', 'Responsive design'],
          out: 'A live page you can send to anyone, hosted on GitHub Pages.',
          ext: ['Add a dark mode with CSS variables', 'Pass a Lighthouse accessibility check'],
        },
        next: 'Make the page react to people. Level 2 adds JavaScript and the DOM.',
      },
      {
        t: 'JavaScript and the DOM',
        focus: 'Variables, functions, events and DOM manipulation',
        m: [
          'Use variables, functions, arrays and objects to solve small problems',
          'Select and change page elements and respond to events',
          'Fetch JSON from a public API and show it on a page',
        ],
        r: [
          R('javascript.info', 'https://javascript.info/', 'Tutorial'),
          R('MDN: JavaScript Guide', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide', 'Docs'),
          R('Eloquent JavaScript', 'https://eloquentjavascript.net/', 'Book'),
        ],
        tools: ['Browser console', 'ESLint', 'Prettier', 'npm'],
        p: {
          t: 'Interactive quiz application',
          d: 'A multiple-choice quiz with a score, a timer and a results screen, driven by a questions array.',
          diff: 'Beginner',
          skills: ['DOM events', 'Arrays and objects', 'State handling'],
          out: 'A quiz anyone can play in the browser, with questions kept in a separate data file.',
          ext: ['Load questions from a JSON API', 'Save the best score in localStorage'],
        },
        next: 'Manage bigger interfaces without tangled code. Level 3 introduces React.',
      },
      {
        t: 'React and frontend',
        focus: 'Components, state and a modern build setup',
        m: [
          'Build components that take props and manage state with hooks',
          'Fetch data and handle loading and error states',
          'Set up a Vite project and organise components into folders',
        ],
        r: [
          R('React: Learn', 'https://react.dev/learn', 'Docs'),
          R('Thinking in React', 'https://react.dev/learn/thinking-in-react', 'Tutorial'),
          R('Vite: Getting started', 'https://vite.dev/guide/', 'Docs'),
        ],
        tools: ['Vite', 'React DevTools', 'Git branches', 'AI pair-programmer'],
        p: {
          t: 'Task management application',
          d: 'A task board where you add, edit, filter and complete tasks, with state kept in React.',
          diff: 'Intermediate',
          skills: ['React hooks', 'Component design', 'Forms and lists'],
          out: 'A multi-view task app with filters and persistent data.',
          ext: ['Add drag and drop between columns', 'Add keyboard shortcuts'],
        },
        next: 'Your interface needs real data. Level 4 builds the server side.',
      },
      {
        t: 'Backend and APIs',
        focus: 'Node.js, Express and REST design',
        m: [
          'Write a Node.js server that handles routes and JSON',
          'Design REST endpoints with correct methods and status codes',
          'Test every endpoint with an API client',
        ],
        r: [
          R('Node.js: Learn', 'https://nodejs.org/en/learn', 'Docs'),
          R('Express: Getting started', 'https://expressjs.com/en/starter/installing.html', 'Docs'),
          R('MDN: HTTP overview', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview', 'Docs'),
          R('Postman Learning Center', 'https://learning.postman.com/', 'Tutorial'),
        ],
        tools: ['Node.js', 'Express', 'Postman', 'dotenv'],
        p: {
          t: 'REST API',
          d: 'A notes or bookmarks API with create, read, update and delete routes, validation and clear errors.',
          diff: 'Intermediate',
          skills: ['Routing', 'Validation', 'HTTP status codes'],
          out: 'A documented API that your Level 3 frontend can call.',
          ext: ['Add pagination and search', 'Write API docs with example requests'],
        },
        next: 'Data needs a home. Level 5 adds databases and sign-in.',
      },
      {
        t: 'Databases and authentication',
        focus: 'SQL, data modelling, sessions and tokens',
        m: [
          'Model tables and relationships, then query them with SQL',
          'Connect your API to a database',
          'Add sign-up, login and protected routes',
        ],
        r: [
          R('SQLBolt', 'https://sqlbolt.com/', 'Interactive'),
          R('PostgreSQL tutorial', 'https://www.postgresql.org/docs/current/tutorial.html', 'Docs'),
          R(
            'OWASP: Authentication cheat sheet',
            'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html',
            'Docs'
          ),
        ],
        tools: ['PostgreSQL', 'ORM or query builder', 'Password hashing', 'Environment secrets'],
        p: {
          t: 'Full-stack application',
          d: 'A complete app with accounts, a database and a React frontend, such as a habit tracker or study planner.',
          diff: 'Advanced',
          skills: ['SQL', 'Authentication', 'Frontend and backend integration'],
          out: 'An app where each person signs in and sees only their own data.',
          ext: ['Add password reset by email', 'Add role-based access'],
        },
        next: 'Make it real. Level 6 covers deployment, testing and security.',
      },
      {
        t: 'Deployment, testing and security',
        focus: 'Shipping, automated checks and safe defaults',
        m: [
          'Write unit tests for key logic',
          'Set up a CI workflow that runs tests on every push',
          'Deploy the app and review it against the OWASP Top 10',
        ],
        r: [
          R('Vercel docs', 'https://vercel.com/docs', 'Docs'),
          R('Vitest guide', 'https://vitest.dev/guide/', 'Docs'),
          R('GitHub Actions docs', 'https://docs.github.com/en/actions', 'Docs'),
          R('OWASP Top Ten', 'https://owasp.org/www-project-top-ten/', 'Docs'),
        ],
        tools: ['GitHub Actions', 'Vitest', 'Hosting platform', 'Environment variables'],
        p: {
          t: 'Production-ready deployment',
          d: 'Take your full-stack app live with tests, CI, a clear README and a security review.',
          diff: 'Advanced',
          skills: ['CI/CD', 'Testing', 'Security basics'],
          out: 'A public URL, a passing pipeline and a README another developer can follow.',
          ext: ['Add error monitoring', 'Add a staging environment'],
        },
        next: 'You finished the route. Show your projects on your profile and pick a second roadmap.',
      },
    ],
  },
  {
    id: 'uiux',
    name: 'UI/UX Design',
    short: 'UI/UX',
    tag: 'Design things people can actually use.',
    desc: 'Learn the principles, research users, sketch flows, design in high fidelity, build a small design system and test it with real people.',
    stages: [
      {
        t: 'Design foundations',
        focus: 'Usability principles and how people see',
        m: [
          "Name and explain Nielsen's ten usability heuristics",
          'Describe visual hierarchy, contrast and spacing using examples',
          'Identify three laws of UX in apps you use',
        ],
        r: [
          R('Laws of UX', 'https://lawsofux.com/', 'Docs'),
          R('NN/g: 10 usability heuristics', 'https://www.nngroup.com/articles/ten-usability-heuristics/', 'Docs'),
          R('Material Design 3', 'https://m3.material.io/', 'Docs'),
        ],
        tools: ['Figma', 'FigJam', 'Notes app', 'Screenshot annotation'],
        p: {
          t: 'Heuristic audit of a familiar app',
          d: 'Pick an app you use daily and evaluate five screens against the ten heuristics.',
          diff: 'Beginner',
          skills: ['Heuristic evaluation', 'Critique', 'Written findings'],
          out: 'A short report with annotated screenshots and a ranked list of issues.',
          ext: ['Suggest a fix for each issue', 'Compare two competing apps'],
        },
        next: 'Opinions need evidence. Level 2 covers user research.',
      },
      {
        t: 'User research',
        focus: 'Interviews, personas and problem framing',
        m: [
          'Write an interview guide with open, non-leading questions',
          'Run two short interviews and record the findings',
          'Turn your findings into a persona and a problem statement',
        ],
        r: [
          R('NN/g: UX articles', 'https://www.nngroup.com/articles/', 'Docs'),
          R(
            'Interaction Design Foundation library',
            'https://www.interaction-design.org/literature',
            'Docs'
          ),
          R('Figma: Learn design', 'https://www.figma.com/resources/learn-design/', 'Tutorial'),
        ],
        tools: ['FigJam', 'Google Forms', 'Voice recorder', 'Affinity mapping'],
        p: {
          t: 'User interviews and persona',
          d: 'Interview two students about how they plan their study week, then synthesise what you heard.',
          diff: 'Beginner',
          skills: ['Interviewing', 'Synthesis', 'Problem framing'],
          out: 'A one-page research summary with a persona and a how-might-we statement.',
          ext: ['Add a journey map', 'Interview a third person and revise'],
        },
        next: 'You know the problem. Level 3 explores solutions with flows and wireframes.',
      },
      {
        t: 'Flows and wireframes',
        focus: 'Information architecture, flows and low-fidelity layouts',
        m: [
          'Map a user flow from entry to goal',
          'Sketch three layout options for one screen',
          'Build a clickable low-fidelity wireframe',
        ],
        r: [
          R('Figma: Learn design', 'https://www.figma.com/resources/learn-design/', 'Tutorial'),
          R('Figma Help Center', 'https://help.figma.com/hc/en-us', 'Docs'),
        ],
        tools: ['Figma', 'Paper and pen', 'FigJam', 'Prototype mode'],
        p: {
          t: 'Low-fidelity wireframes for a campus app',
          d: 'Design the core flow for a study-group finder in grayscale, with no colour and no final fonts.',
          diff: 'Beginner',
          skills: ['Wireframing', 'User flows', 'Layout'],
          out: 'A clickable prototype of five screens that you can put in front of a tester.',
          ext: ['Design the empty and error states', 'Add a second flow for new users'],
        },
        next: 'Make it look and feel right. Level 4 adds visual design.',
      },
      {
        t: 'Visual design',
        focus: 'Type, colour, spacing and accessible contrast',
        m: [
          'Pair two typefaces and set a type scale',
          'Build a colour palette that passes WCAG contrast',
          'Apply an 8-point spacing system to a layout',
        ],
        r: [
          R('Material Design: Typography', 'https://m3.material.io/styles/typography/overview', 'Docs'),
          R('Google Fonts Knowledge', 'https://fonts.google.com/knowledge', 'Docs'),
          R('WebAIM Contrast Checker', 'https://webaim.org/resources/contrastchecker/', 'Interactive'),
        ],
        tools: ['Figma styles', 'Google Fonts', 'Contrast checker', 'Palette tools'],
        p: {
          t: 'High-fidelity landing page redesign',
          d: 'Redesign the landing page of a product you like, with a clear hierarchy and a considered type and colour system.',
          diff: 'Intermediate',
          skills: ['Typography', 'Colour', 'Visual hierarchy'],
          out: 'Desktop and mobile frames, with notes explaining each design decision.',
          ext: ['Design a dark theme', 'Animate one interaction in a prototype'],
        },
        next: 'Make your decisions reusable. Level 5 builds a design system.',
      },
      {
        t: 'Design systems and prototyping',
        focus: 'Components, tokens and interactive prototypes',
        m: [
          'Create reusable components with variants',
          'Define colour, type and spacing tokens',
          'Prototype a flow with transitions and states',
        ],
        r: [
          R('Atomic Design', 'https://atomicdesign.bradfrost.com/', 'Book'),
          R('Material Design: Components', 'https://m3.material.io/components', 'Docs'),
          R('Figma Help Center', 'https://help.figma.com/hc/en-us', 'Docs'),
        ],
        tools: ['Figma components', 'Variables and tokens', 'Prototyping', 'Plugins'],
        p: {
          t: 'Mini design system',
          d: 'Build buttons, inputs, cards and a navigation bar with variants, then use them on two screens.',
          diff: 'Intermediate',
          skills: ['Components', 'Tokens', 'Documentation'],
          out: 'A shared Figma library with usage notes that a teammate could pick up.',
          ext: ['Add accessibility notes to each component', 'Export tokens as CSS variables'],
        },
        next: 'Check it works for real people. Level 6 covers testing and handoff.',
      },
      {
        t: 'Testing, accessibility and handoff',
        focus: 'Usability testing, WCAG and developer handoff',
        m: [
          'Run a usability test with three people and record the issues',
          'Check your design against WCAG success criteria',
          'Prepare specs and assets for developers',
        ],
        r: [
          R('NN/g: Usability testing 101', 'https://www.nngroup.com/articles/usability-testing-101/', 'Docs'),
          R('WCAG 2.2 quick reference', 'https://www.w3.org/WAI/WCAG22/quickref/', 'Docs'),
          R('The A11y Project', 'https://www.a11yproject.com/', 'Docs'),
        ],
        tools: ['Screen recording', 'WCAG checklist', 'Figma Dev Mode', 'Case study template'],
        p: {
          t: 'Case study with a usability test',
          d: 'Write a full case study of one project, from problem through test results and what you changed.',
          diff: 'Advanced',
          skills: ['Usability testing', 'Accessibility', 'Storytelling'],
          out: 'A published case study with before and after screens and test evidence.',
          ext: ['Present it to the FMH community', 'Rebuild the main screen in code'],
        },
        next: 'You finished the route. Add the case study to your portfolio and try the Web Development roadmap.',
      },
    ],
  },
  {
    id: 'ai',
    name: 'AI and Machine Learning',
    short: 'AI and ML',
    tag: 'Teach computers to find patterns.',
    desc: 'Start with Python and data, move through classic machine learning and deep learning, then build and ship an AI app.',
    stages: [
      {
        t: 'Python and maths basics',
        focus: 'Python, statistics and linear algebra intuition',
        m: [
          'Write Python functions, loops and classes',
          'Compute mean, median and standard deviation by hand and in code',
          'Explain vectors and matrices with a simple example',
        ],
        r: [
          R('Python: Getting started', 'https://www.python.org/about/gettingstarted/', 'Docs'),
          R('Kaggle Learn: Python', 'https://www.kaggle.com/learn/python', 'Course'),
          R('3Blue1Brown: Linear algebra', 'https://www.3blue1brown.com/topics/linear-algebra', 'Video'),
        ],
        tools: ['Python', 'Jupyter', 'Google Colab', 'Git'],
        p: {
          t: 'Exam score statistics notebook',
          d: 'Analyse a list of scores in a notebook and report centre, spread and outliers with plain-language notes.',
          diff: 'Beginner',
          skills: ['Python', 'Statistics', 'Notebooks'],
          out: 'A readable notebook that someone else can rerun from top to bottom.',
          ext: ['Add a histogram', 'Compare two classes'],
        },
        next: 'Real data is messy. Level 2 covers analysis with NumPy and pandas.',
      },
      {
        t: 'Data analysis',
        focus: 'NumPy, pandas and visualisation',
        m: [
          'Load, clean and reshape a CSV with pandas',
          'Handle missing values and duplicates and justify your choices',
          'Make three charts that answer a clear question',
        ],
        r: [
          R('pandas: Getting started', 'https://pandas.pydata.org/docs/getting_started/index.html', 'Docs'),
          R('NumPy: Absolute beginners', 'https://numpy.org/doc/stable/user/absolute_beginners.html', 'Docs'),
          R('Kaggle Learn: Pandas', 'https://www.kaggle.com/learn/pandas', 'Course'),
          R('Matplotlib tutorials', 'https://matplotlib.org/stable/tutorials/index.html', 'Tutorial'),
        ],
        tools: ['pandas', 'NumPy', 'Matplotlib', 'Kaggle datasets'],
        p: {
          t: 'Exploratory analysis of a public dataset',
          d: 'Choose a public dataset, ask three questions about it and answer them with code and charts.',
          diff: 'Beginner',
          skills: ['Data cleaning', 'Visualisation', 'Asking questions'],
          out: 'A notebook that tells a clear story from raw data to findings.',
          ext: ['Publish it on Kaggle', 'Add an interactive chart'],
        },
        next: 'Find patterns automatically. Level 3 introduces machine learning.',
      },
      {
        t: 'Machine learning fundamentals',
        focus: 'Supervised learning, evaluation and overfitting',
        m: [
          'Train a regression and a classification model with scikit-learn',
          'Split data correctly and evaluate with suitable metrics',
          'Explain overfitting and show it on your own data',
        ],
        r: [
          R('scikit-learn user guide', 'https://scikit-learn.org/stable/user_guide.html', 'Docs'),
          R('Kaggle Learn: Intro to ML', 'https://www.kaggle.com/learn/intro-to-machine-learning', 'Course'),
          R(
            'Google ML Crash Course',
            'https://developers.google.com/machine-learning/crash-course',
            'Course'
          ),
        ],
        tools: ['scikit-learn', 'Train/test split', 'Cross-validation', 'Experiment notes'],
        p: {
          t: 'Price prediction model',
          d: 'Predict prices from a tabular dataset, compare two models and explain which features matter.',
          diff: 'Intermediate',
          skills: ['Regression', 'Evaluation', 'Feature thinking'],
          out: 'A report with a baseline, two models and an honest comparison.',
          ext: ['Tune hyperparameters', 'Try a different dataset and compare'],
        },
        next: 'Go beyond tables. Level 4 covers neural networks.',
      },
      {
        t: 'Deep learning',
        focus: 'Neural networks, training and vision models',
        m: [
          'Explain forward pass, loss and backpropagation in your own words',
          'Train a small neural network in PyTorch',
          'Fine-tune a pretrained model on a small image dataset',
        ],
        r: [
          R('PyTorch tutorials', 'https://pytorch.org/tutorials/', 'Tutorial'),
          R('3Blue1Brown: Neural networks', 'https://www.3blue1brown.com/topics/neural-networks', 'Video'),
          R('Practical Deep Learning (fast.ai)', 'https://course.fast.ai/', 'Course'),
        ],
        tools: ['PyTorch', 'Colab GPU', 'TensorBoard', 'Pretrained models'],
        p: {
          t: 'Image classifier',
          d: 'Classify photos into a few categories you choose, using transfer learning from a pretrained model.',
          diff: 'Intermediate',
          skills: ['Neural networks', 'Transfer learning', 'Data collection'],
          out: 'A trained model, a confusion matrix and a short list of its failure cases.',
          ext: ['Add data augmentation', 'Test on photos you took yourself'],
        },
        next: 'Work with language. Level 5 covers NLP and LLM applications.',
      },
      {
        t: 'Language models and AI apps',
        focus: 'Transformers, prompting and retrieval',
        m: [
          'Explain tokens, embeddings and attention at a high level',
          'Call a language model API and handle errors and costs',
          'Build a retrieval step that finds relevant text before answering',
        ],
        r: [
          R('Hugging Face LLM course', 'https://huggingface.co/learn/llm-course', 'Course'),
          R('Claude API docs', 'https://docs.claude.com', 'Docs'),
          R('Hugging Face Hub docs', 'https://huggingface.co/docs/hub', 'Docs'),
        ],
        tools: ['LLM API', 'Embeddings', 'Vector search', 'Evaluation prompts'],
        p: {
          t: 'Document Q&A assistant',
          d: 'Answer questions about a set of documents and show the passage each answer came from.',
          diff: 'Advanced',
          skills: ['Prompting', 'Retrieval', 'Evaluation'],
          out: 'An assistant that cites its sources and says when it does not know.',
          ext: ['Add a test set of questions', 'Compare two retrieval settings'],
        },
        next: 'Make it usable. Level 6 covers deployment and responsible AI.',
      },
      {
        t: 'Deployment and responsible AI',
        focus: 'Serving models, monitoring and fairness',
        m: [
          'Wrap a model in a simple web app',
          'Write a model card that states limits and intended use',
          'Check results across groups and document the gaps',
        ],
        r: [
          R('Hugging Face Spaces', 'https://huggingface.co/docs/hub/spaces', 'Docs'),
          R('Streamlit docs', 'https://docs.streamlit.io/', 'Docs'),
          R('Gradio guides', 'https://www.gradio.app/guides', 'Tutorial'),
          R('People + AI Guidebook', 'https://pair.withgoogle.com/guidebook/', 'Docs'),
        ],
        tools: ['Streamlit or Gradio', 'Model cards', 'Hosting', 'Fairness checks'],
        p: {
          t: 'Deployed ML demo with a model card',
          d: 'Publish one of your models as a public web demo with a model card and a clear statement of limits.',
          diff: 'Advanced',
          skills: ['Deployment', 'Documentation', 'Responsible AI'],
          out: 'A public demo link and a model card a stranger could understand.',
          ext: ['Add usage logging', 'Add a feedback button'],
        },
        next: 'You finished the route. Add the demo to your portfolio and try the Web Development roadmap.',
      },
    ],
  },
];

export const RM = Object.fromEntries(ROADMAPS.map((r) => [r.id, r]));

export const PROJECTS = [];
export const RESOURCES = [];

ROADMAPS.forEach((r) => {
  r.stages.forEach((s, i) => {
    PROJECTS.push({ id: `${r.id}-${i}`, rid: r.id, lv: i, ...s.p });
    s.r.forEach((x, j) => {
      RESOURCES.push({ id: `${r.id}-${i}-${j}`, rid: r.id, lv: i, t: x.t, u: x.u, ty: x.ty });
    });
  });
});

export const PBY = Object.fromEntries(PROJECTS.map((x) => [x.id, x]));

export const COMING = [
  ['android', 'Android Development', 'Kotlin, Jetpack Compose and publishing your first app.'],
  ['security', 'Cybersecurity', 'Networking, web security and safe practice labs.'],
  ['data', 'Data Science', 'Statistics, SQL and storytelling with data.'],
  ['cloud', 'Cloud Computing and DevOps', 'Linux, containers, CI/CD and cloud platforms.'],
];

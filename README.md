# StudyAI – AI Student Assistant

StudyAI is an AI-powered student assistant chatbot built using Django and Google's Gemini API. It helps students get answers to their study-related questions and programming queries through an interactive chat interface.

## Features

- AI-powered conversations using Google Gemini API.
- User registration, login and logout.
- Personal chat history for each user.
- Create new conversations.
- Rename and delete conversations.
- Search previous chats.
- Markdown-formatted AI responses.
- Syntax highlighting for code blocks.
- Copy AI responses and code snippets.
- Export conversations as PDF or text files.
- Responsive design for desktop, tablet and mobile devices.

## Technologies Used

- Python
- Django
- Google Gemini API
- HTML
- CSS
- JavaScript
- SQLite
- Marked.js
- Highlight.js
- DOMPurify
- jsPDF

## Project Screenshots

### 1. Login Page

![Login Page](screenshot/login.png)

### 2. Signup Page

![Signup Page](screenshot/signup.png)

### 3. Main Dashboard

![StudyAI Dashboard](screenshot/chat%20interface.png)

### 4. Chat History

![Chat History](screenshot/chat%20history.png)

### 5. Mobile Responsive View

![Mobile View](screenshot/mobile%20view.png)

## Project Structure

```text
AI_Student_Assistant/
│
├── chatbot/
│   ├── migrations/
│   ├── static/
│   │   └── Chatbot/
│   │       ├── script.js
│   │       └── style.css
│   ├── templates/
│   │   └── Chatbot/
│   │       ├── index.html
│   │       ├── login.html
│   │       └── signup.html
│   ├── models.py
│   ├── views.py
│   └── urls.py
│
├── config/
│   ├── settings.py
│   └── urls.py
│
├── screenshot/
│   ├── login.png
│   ├── signup.png
│   ├── chat interface.png
│   ├── chat history.png
│   └── mobile view.png
│
├── .gitignore
├── manage.py
├── requirements.txt
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/riyaa-riyaa/StudyAI.git
cd StudyAI
```

### 2. Create a virtual environment

```bash
python -m venv .venv
```

### 3. Activate the virtual environment

Windows:

```bash
.venv\Scripts\activate
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure the Gemini API Key

Create a `.env` file in the project root directory.

Add your API key:

```env
GEMINI_API_KEY=your_api_key_here
```

Get your API key from [Google AI Studio](https://aistudio.google.com/).

### 6. Apply database migrations

```bash
python manage.py migrate
```

### 7. Run the development server

```bash
python manage.py runserver
```

Open your browser and visit:

```text
http://127.0.0.1:8000/
```

## Security

- Never upload your `.env` file or API keys to GitHub.
- Keep sensitive credentials private.

## Author

**Riya**

GitHub: [https://github.com/riyaa-riyaa](https://github.com/riyaa-riyaa)

---

*StudyAI – Your AI-powered study companion.*
// DOM elements
const questionElement = document.getElementById('question');
const choices = Array.from(document.getElementsByClassName('choice-text'));
const progressText = document.getElementById('progressText');
const scoreText = document.getElementById('score');
const progressBarFull = document.getElementById('progressBarFull');
const gameOverScreen = document.getElementById('game-over');
const finalScoreText = document.getElementById('final-score');
const restartButton = document.getElementById('restart-btn');
const commonVerbsProgressBar = document.getElementById('commonVerbsProgressBar'); // For the common verbs progress bar

// Game variables
let verbData = {};
let currentQuestion = {};
let acceptingAnswers = false;
let score = 0;
let questionCounter = 0;
const MAX_QUESTIONS = 10;
const CORRECT_BONUS = 10;
let availableQuestions = [];
let answeredQuestions = new Set(); // To track answered questions

// Fetch verb data and start the game immediately
fetch('FrenchVerbs.json')
    .then(response => response.json())
    .then(data => {
        verbData = data;
        startGame();
    })
    .catch(error => {
        console.error('Error fetching JSON:', error);
    });

// Start the game
const startGame = () => {
    gameOverScreen.style.display = 'none';
    questionCounter = 0;
    score = 0;
    scoreText.innerText = score;
    availableQuestions = generateQuestions();
    getNewQuestion();
};

// Generate 10 random questions
const generateQuestions = () => {
    let questions = [];
    const verbs = Object.keys(verbData);
    const tenses = ["présent", "passé composé", "imparfait", "futur simple"];
    const persons = ["1e personne du singulier", "2e personne du singulier", "3e personne du singulier", "1e personne du pluriel", "2e personne du pluriel", "3e personne du pluriel"];

    while (questions.length < MAX_QUESTIONS) {
        const verb = verbs[Math.floor(Math.random() * verbs.length)];
        const person = persons[Math.floor(Math.random() * persons.length)];
        const tense = tenses[Math.floor(Math.random() * tenses.length)];
        let conjugation = extractConjugation(verb, tense, person);

        if (conjugation) {
            const questionKey = `${verb}-${tense}-${person}`; // Unique key for the question
            if (!answeredQuestions.has(questionKey)) {
                questions.push({
                    question: `Conjuger le verbe ${verb} à la ${person} au ${tense} :`,
                    answer: conjugation,
                    verb, tense, person, questionKey
                });
            }
        }
    }
    return questions;
};

// Extract the correct conjugation from JSON
const extractConjugation = (verb, tense, person) => {
    let data = verbData[verb][0][tense][0][person];
    if (Array.isArray(data)) {
        return data[0].m || data[0].f || data[0].neutral || "(multiple options)";
    }
    return data;
};

// Function to speak the question in French
const speakQuestion = (question) => {
    const utterance = new SpeechSynthesisUtterance(question);
    utterance.lang = 'fr-FR';
    utterance.rate = 0.8; // Adjust this value for a slower speaking rate

    const setFrenchVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        const frenchVoice = voices.find(voice => voice.lang.toLowerCase().startsWith('fr'));
        if (frenchVoice) {
            utterance.voice = frenchVoice;
        }
        window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.addEventListener('voiceschanged', setFrenchVoice, { once: true });
    } else {
        setFrenchVoice();
    }
};

// Get a new question
const getNewQuestion = () => {
    if (availableQuestions.length === 0 || questionCounter >= MAX_QUESTIONS) {
        return endGame();
    }
    questionCounter++;
    progressText.innerText = `Question ${questionCounter}/${MAX_QUESTIONS}`;
    progressBarFull.style.width = `${(questionCounter / MAX_QUESTIONS) * 100}%`;

    const questionIndex = Math.floor(Math.random() * availableQuestions.length);
    currentQuestion = availableQuestions.splice(questionIndex, 1)[0];
    questionElement.innerText = currentQuestion.question;

    // Speak the question in French
    speakQuestion(currentQuestion.question);

    const correctAnswer = currentQuestion.answer;
    const distractors = generateDistractors(currentQuestion);
    const allChoices = [correctAnswer, ...distractors].sort(() => Math.random() - 0.5);

    choices.forEach((choice, index) => {
        choice.innerText = allChoices[index] || "(N/A)";
        choice.dataset['number'] = index + 1;
    });

    acceptingAnswers = true;
};

// Generate distractors
const generateDistractors = (question) => {
    const tenses = ["présent", "passé composé", "imparfait", "futur simple"];
    return tenses
        .filter(t => t !== question.tense)
        .map(t => extractConjugation(question.verb, t, question.person))
        .filter(Boolean)
        .slice(0, 3);
};

// Handle answer selection
choices.forEach(choice => {
    choice.addEventListener('click', e => {
        if (!acceptingAnswers) return;
        acceptingAnswers = false;
        const selectedChoice = e.target;
        const selectedAnswer = selectedChoice.innerText;
        const isCorrect = selectedAnswer === currentQuestion.answer;

        selectedChoice.parentElement.classList.add(isCorrect ? 'correct' : 'incorrect');
        if (isCorrect) {
            incrementScore(CORRECT_BONUS);
            answeredQuestions.add(currentQuestion.questionKey); // Mark the question as answered
        }

        setTimeout(() => {
            selectedChoice.parentElement.classList.remove(isCorrect ? 'correct' : 'incorrect');
            getNewQuestion();
        }, 1000);
    });
});

// Increment score
const incrementScore = num => {
    score += num;
    scoreText.innerText = score;
};

// End the game
const endGame = () => {
    document.getElementById('game').style.display = 'none';
    gameOverScreen.style.display = 'block';
    finalScoreText.innerText = score;

    // Update the progress bar based on the total questions answered correctly
    const progressPercentage = (answeredQuestions.size / MAX_QUESTIONS) * 100;
    commonVerbsProgressBar.style.width = `${progressPercentage}%`;
    commonVerbsProgressBar.style.background = `linear-gradient(to right, red, yellow, green)`; // Gradient from red to green
};

// Restart the game
restartButton.addEventListener('click', startGame);

// commonverbgame.js
// This file contains the game logic. At game over, it checks the current high score from the server
// and updates it if the final score is higher. It displays the high score in a header element,
// reads the question aloud in French (at a slower rate), and allows answering by clicking or speaking.
// Correct answers highlight green; incorrect answers highlight red.

const questionElement = document.getElementById('question');
const choices = Array.from(document.getElementsByClassName('choice-text'));
const progressText = document.getElementById('progressText');
const scoreText = document.getElementById('score');
const highScoreText = document.getElementById('highscore'); // Element for displaying high score
const progressBarFull = document.getElementById('progressBarFull');
const gameOverScreen = document.getElementById('game-over');
const finalScoreText = document.getElementById('final-score');
const restartButton = document.getElementById('restart-btn');

let verbData = {};
let currentQuestion = {};
let acceptingAnswers = false;
let score = 0;
let questionCounter = 0;
const MAX_QUESTIONS = 10;
const CORRECT_BONUS = 10;
let availableQuestions = [];
let recognition; // Global speech recognition instance

// Function to fetch and update the high score display from the server
const fetchHighScore = async () => {
    try {
        const response = await fetch('http://localhost:5050/record');
        const data = await response.json();
        highScoreText.innerText = data.score;
    } catch (error) {
        console.error('Error fetching high score:', error);
        highScoreText.innerText = 0;
    }
};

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
    document.getElementById('game').style.display = 'flex';
    questionCounter = 0;
    score = 0;
    scoreText.innerText = score;
    availableQuestions = generateQuestions();
    getNewQuestion();
    // Fetch high score to update header
    fetchHighScore();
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
            questions.push({
                question: `Conjuguer le verbe ${verb} à la ${person} au ${tense} :`,
                answer: conjugation,
                verb, tense, person
            });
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

// Handle answer selection, called by click or speech recognition
const handleAnswer = (isCorrect) => {
    if (isCorrect) {
        incrementScore(CORRECT_BONUS);
    }
    // Stop any ongoing speech recognition
    if (recognition) {
        recognition.abort();
    }
    setTimeout(() => {
        getNewQuestion();
    }, 1000);
};

// Get a new question, update HUD, read it aloud, and start speech recognition for answer input
const getNewQuestion = () => {
    // Cancel any queued speech to prevent repeating the question
    window.speechSynthesis.cancel();
    
    // Abort any previous speech recognition
    if (recognition) {
        recognition.abort();
    }

    if (availableQuestions.length === 0 || questionCounter >= MAX_QUESTIONS) {
        return endGame();
    }
    questionCounter++;
    progressText.innerText = `Question ${questionCounter}/${MAX_QUESTIONS}`;
    progressBarFull.style.width = `${(questionCounter / MAX_QUESTIONS) * 100}%`;

    const questionIndex = Math.floor(Math.random() * availableQuestions.length);
    currentQuestion = availableQuestions.splice(questionIndex, 1)[0];
    questionElement.innerText = currentQuestion.question;
    
    // Use the Web Speech API to speak out the question in French at a slower rate
    const utterance = new SpeechSynthesisUtterance(currentQuestion.question);
    utterance.lang = 'fr-FR';
    utterance.rate = 0.4; // Slower speaking rate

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

    const correctAnswer = currentQuestion.answer;
    const distractors = generateDistractors(currentQuestion);
    const allChoices = [correctAnswer, ...distractors].sort(() => Math.random() - 0.5);

    choices.forEach((choice, index) => {
        choice.innerText = allChoices[index] || "(N/A)";
        choice.dataset['number'] = index + 1;
    });

    acceptingAnswers = true;

    // Start speech recognition for answer input
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.lang = 'fr-FR';
        recognition.continuous = true;      // Keep listening until we abort
        recognition.interimResults = true;    // Allow interim results

        recognition.onstart = () => {
            console.log("Speech recognition started.");
        };

        recognition.onresult = (event) => {
            let interimTranscript = "";
            let finalTranscript = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                } else {
                    interimTranscript += event.results[i][0].transcript;
                }
            }
            console.log("Interim transcript:", interimTranscript);
            console.log("Final transcript:", finalTranscript);

            // Process only if we have a final transcript
            if (finalTranscript.trim().length > 0) {
                finalTranscript = finalTranscript.trim().toLowerCase();
                console.log("Processed final recognized speech:", finalTranscript);
                const isCorrect = finalTranscript === correctAnswer.toLowerCase();
                
                // Find the choice element that matches the spoken answer
                const matchingChoice = choices.find(choice => choice.innerText.trim().toLowerCase() === finalTranscript);
                if (matchingChoice) {
                    matchingChoice.parentElement.classList.add(isCorrect ? 'correct' : 'incorrect');
                    setTimeout(() => {
                        matchingChoice.parentElement.classList.remove(isCorrect ? 'correct' : 'incorrect');
                    }, 1000);
                } else if (isCorrect) {
                    // Highlight the correct answer if no direct match found
                    const correctChoice = choices.find(choice => choice.innerText.trim().toLowerCase() === correctAnswer.toLowerCase());
                    if (correctChoice) {
                        correctChoice.parentElement.classList.add('correct');
                        setTimeout(() => {
                            correctChoice.parentElement.classList.remove('correct');
                        }, 1000);
                    }
                }
                recognition.abort(); // Stop recognition after processing final result
                handleAnswer(isCorrect);
            }
        };

        recognition.onerror = (event) => {
            console.error("Speech recognition error:", event.error);
        };

        recognition.onend = () => {
            console.log("Speech recognition ended.");
        };

        recognition.start();
    } else {
        console.log("Speech recognition not supported in this browser.");
    }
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

// Handle answer selection by click (with highlighting)
choices.forEach(choice => {
    choice.addEventListener('click', e => {
        if (!acceptingAnswers) return;
        acceptingAnswers = false;
        if (recognition) {
            recognition.abort();
        }
        const selectedChoice = e.target;
        const selectedAnswer = selectedChoice.innerText;
        const isCorrect = selectedAnswer === currentQuestion.answer;
        // Highlight the container in green (correct) or red (incorrect)
        selectedChoice.parentElement.classList.add(isCorrect ? 'correct' : 'incorrect');
        handleAnswer(isCorrect);
        setTimeout(() => {
            selectedChoice.parentElement.classList.remove(isCorrect ? 'correct' : 'incorrect');
        }, 1000);
    });
});

// Increment score
const incrementScore = num => {
    score += num;
    scoreText.innerText = score;
};

// End the game and check/update the high score in the database
const endGame = async () => {
    document.getElementById('game').style.display = 'none';
    gameOverScreen.style.display = 'block';
    finalScoreText.innerText = score;

    try {
        const response = await fetch('http://localhost:5050/record');
        const data = await response.json();
        const currentHighScore = data.score;
        const recordId = data.id;

        if (score > currentHighScore) {
            if (recordId) {
                await fetch(`http://localhost:5050/record/${recordId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ score })
                });
            } else {
                await fetch('http://localhost:5050/record', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ score })
                });
            }
        }
        fetchHighScore();
    } catch (error) {
        console.error('Error updating high score:', error);
    }
};

// Restart the game when the restart button is clicked
restartButton.addEventListener('click', startGame);

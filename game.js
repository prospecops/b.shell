const question = document.querySelector('#question');
const choices = Array.from(document.querySelectorAll('.choice-text'));
const progressText = document.querySelector('#progressText');
const scoreText = document.querySelector('#score');
const progressBarFull = document.querySelector('#progressBarFull');

let currentQuestion = {}
let acceptingAnswers = true
let score = 0
let questionCounter = 0
let availableQuestions = []

let questions = [
    {
        question: "Conjugate the verb 'Mourir' in 'Passé Composé' & '3ième personne pluriel' ",
        choice1: 'elles sont mortes',
        choice2: 'elles ont mortes',
        choice3: 'elles sont mort',
        choice4: 'elles ont mort',
        answer: 1,
    },

    {
        question: "Conjugate the verb 'Savoir' in 'Subjonctif Présent' & '2ième personne pluriel' ",
        choice1: 'vous saviez',
        choice2: 'vous sachiez',
        choice3: 'vous sauriez',
        choice4: 'vous aviez su',
        answer: 2,
    },

    {
        question: "Conjugate the verb 'Commencer' in 'Imparfait' & '1ième personne pluriel' ",
        choice1: 'nous commencons',
        choice2: 'nous commençons',
        choice3: 'nous commençions',
        choice4: 'nous commencions',
        answer: 4,
    },

    {
        question: "Conjugate the verb 'Vouloir' in 'Contionnel Passé' & '2ième personne singulier' ",
        choice1: 'tu voudrais',
        choice2: 'tu aurais voulu',
        choice3: 'tu veuilles',
        choice4: 'tu avais voulu',
        answer: 2,
    },

    {
        question: "Conjugate the verb 'Manger' in 'Future Simple' & '3ième personne singulier' ",
        choice1: 'il mangerez',
        choice2: 'il mangerai',
        choice3: 'il mangera',
        choice4: 'il mangerons',
        answer: 3,
    },


]


const SCORE_POINTS = 100
const MAX_QUESTIONS = 5

startGame = () => {
    questionCounter = 0
    score = 0
    availableQuestions = [...questions]
    getNewQuestion()
}

getNewQuestion = () => {
    if(availableQuestions.length == 0 || questionCounter > MAX_QUESTIONS){
        localStorage.setItem('mostRecentScore', score)
        return window.location.assign('/end.html')
    }
    questionCounter++
    progressText.innerText = `Question ${questionCounter} of ${MAX_QUESTIONS}`
    progressBarFull.style.width = `${(questionCounter/MAX_QUESTIONS) * 100}%`

    const questionsIndex = Math.floor(Math.random() * availableQuestions.length)
    currentQuestion = availableQuestions[questionsIndex]
    question.innerText = currentQuestion.question

    choices.forEach(choice => {
        const number = choice.dataset['number']
        choice.innerText = currentQuestion ['choice' + number]
    })

    availableQuestions.splice(questionsIndex, 1)

    acceptingAnswers = true

}

choices.forEach(choice => {
    choice.addEventListener('click', e => {
        if (!acceptingAnswers) return
        
        acceptingAnswers = false
        
        const selectedChoice = e.target
        const selectedAnswer = selectedChoice.dataset['number']

        let classToApply = selectedAnswer == currentQuestion.answer ? 'correct' : 'incorrect'

        if (classToApply == 'correct') {
            incrementScore(SCORE_POINTS)
        }


        selectedChoice.parentElement.classList.add(classToApply)

        setTimeout(() => {
            selectedChoice.parentElement.classList.remove(classToApply)
            getNewQuestion()

        }, 1000)
    })
})


incrementScore = num => {
    score +=num
    scoreText.innerText = score
}

startGame()

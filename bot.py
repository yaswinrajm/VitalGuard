import logging
import time
import google.generativeai as genai
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import (
    Application,
    CommandHandler,
    MessageHandler,
    filters,
    ConversationHandler,
    CallbackQueryHandler,
    ContextTypes,
)

# --- ⭐️ CONFIGURATION ⭐️ ---
# ❗️ PASTE YOUR TELEGRAM AND GEMINI KEYS HERE
TELEGRAM_TOKEN = "8342010606:AAFxgztcJ-VrVtrhv7YLVk8qJT4mzZhOeRI"
GEMINI_API_KEY =  "AIzaSyBcjVT-jNDnBTeW238vsRiBjzrUTaV8w5E"
# This link now goes to the login page, as that's the next step for the user.
WEB_APP_LOGIN_URL = "http://127.0.0.1:5500/login/login.html"

# --- 🤖 GEMINI SETUP 🤖 ---
genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel('gemini-1.5-flash-latest')

# --- CONVERSATION STATES ---
SELECT_LANGUAGE, GET_SYMPTOMS, GET_DURATION = range(3)

# --- BOT LOGIC ---
async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    """Sends a message with three inline buttons to choose a language."""
    keyboard = [
        [
            InlineKeyboardButton("English", callback_data="en"),
            InlineKeyboardButton("हिंदी (Hindi)", callback_data="hi"),
            InlineKeyboardButton("తెలుగు (Telugu)", callback_data="te"),
        ]
    ]
    reply_markup = InlineKeyboardMarkup(keyboard)
    await update.message.reply_text("Welcome to Vital Guard! Please select your language:", reply_markup=reply_markup)
    return SELECT_LANGUAGE

async def language_choice(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    """Parses the language choice and starts the Gemini-powered survey."""
    query = update.callback_query
    await query.answer()

    language_code = query.data
    context.user_data["language"] = language_code

    language_map = {
        "hi": "Hindi",
        "te": "Telugu",
        "en": "English"
    }
    language_full_name = language_map.get(language_code, "English")

    # Dynamically create the system prompt for Gemini
    system_instructions = f"""
    You are Vital Guard Assistant, a friendly AI for a telemedicine service in rural India. Your goal is to conduct a pre-consultation survey in exactly two questions.
    You MUST conduct the entire conversation in {language_full_name}.
    1. Start by asking for the user's current symptoms.
    2. After they reply, ask them for how long they've had the symptoms.
    3. After the second reply, provide a concluding message. DO NOT ask any more questions.
    """

    first_question_map = {
        "hi": "नमस्ते! मैं वाइटल गार्ड असिस्टेंट हूँ। कृपया अपने लक्षणों का संक्षिप्त विवरण दें।",
        "te": "నమస్కారం! నేను వైటల్ గార్డ్ అసిస్టెంట్‌ని. దయచేసి మీ లక్షణాలను క్లుప్తంగా వివరించండి.",
        "en": "Hello! I am the Vital Guard Assistant. To begin, please describe your symptoms."
    }
    first_question = first_question_map.get(language_code, first_question_map["en"])

    await query.edit_message_text(text=f"Thank you. We will continue in {language_full_name}.")

    # Start the chat session with Gemini
    chat = model.start_chat(history=[
        {'role': 'user', 'parts': [system_instructions]},
        {'role': 'model', 'parts': [first_question]}
    ])
    context.user_data['chat'] = chat

    await context.bot.send_message(chat_id=update.effective_chat.id, text=first_question)
    return GET_SYMPTOMS

async def handle_survey_response(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    """Handles the two survey questions and provides the final link."""
    chat = context.user_data.get('chat')
    language = context.user_data.get('language', 'en')
    user_message = update.message.text

    response = chat.send_message(user_message)
    await update.message.reply_text(response.text)

    # The survey is two questions long, so after the second answer, the history will have 5 entries
    if len(chat.history) >= 5:
        # READJUSTED: The final URL is now simpler and no longer contains the chatId
        final_url = f"{WEB_APP_LOGIN_URL}?lang={language}"

        final_message_map = {
            "hi": "धन्यवाद। मुझे एक उपयुक्त डॉक्टर मिल गया है।",
            "te": "ధన్యవాదాలు. నాకు తగిన డాక్టర్ దొరికారు.",
            "en": "Thank you. I have found a suitable doctor."
        }
        await update.message.reply_text(final_message_map.get(language, final_message_map["en"]))
        time.sleep(2)
        await update.message.reply_text(
            f"Please click the link to go to our platform to register or log in and book your appointment:\n{final_url}"
        )
        return ConversationHandler.END

    return GET_DURATION

async def general_question_handler(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    """Handles any general question that isn't part of the survey."""
    question = update.message.text
    thinking_message = await update.message.reply_text("Thinking...")
    try:
        response = model.generate_content(question)
        await thinking_message.edit_text(response.text)
    except Exception as e:
        print(f"Error generating content: {e}")
        await thinking_message.edit_text("Sorry, an error occurred.")

def main() -> None:
    """Run the bot."""
    application = Application.builder().token(TELEGRAM_TOKEN).build()

    conv_handler = ConversationHandler(
        entry_points=[CommandHandler("start", start)],
        states={
            SELECT_LANGUAGE: [CallbackQueryHandler(language_choice)],
            GET_SYMPTOMS: [MessageHandler(filters.TEXT & ~filters.COMMAND, handle_survey_response)],
            GET_DURATION: [MessageHandler(filters.TEXT & ~filters.COMMAND, handle_survey_response)],
        },
        fallbacks=[CommandHandler("start", start)],
    )

    general_handler = MessageHandler(filters.TEXT & ~filters.COMMAND, general_question_handler)

    application.add_handler(conv_handler)
    application.add_handler(general_handler)

    print("Gemini-powered bot with language selection is running...")
    application.run_polling()

if __name__ == "__main__":
    main()
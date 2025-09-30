import logging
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

SELECT_LANGUAGE, GET_SYMPTOMS, GET_DURATION = range(3)

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    keyboard = [[
        InlineKeyboardButton("English", callback_data="en"),
        InlineKeyboardButton("हिंदी (Hindi)", callback_data="hi"),
        InlineKeyboardButton("తెలుగు (Telugu)", callback_data="te"),
    ]]
    reply_markup = InlineKeyboardMarkup(keyboard)
    await update.message.reply_text("Welcome! Please select your language:", reply_markup=reply_markup)
    return SELECT_LANGUAGE

async def language_choice(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    query = update.callback_query
    await query.answer()
    language_code = query.data
    context.user_data["language"] = language_code
    lang_name = {"en": "English", "hi": "Hindi", "te": "Telugu"}.get(language_code, "English")
    greetings = {
        "en": "Hello! Please describe your symptoms.",
        "hi": "नमस्ते! कृपया अपने लक्षण बताएं।",
        "te": "హలో! మీ లక్షణాలను వివరించండి.",
    }
    await query.edit_message_text(f"Thank you. We will continue in {lang_name}.")
    await context.bot.send_message(chat_id=update.effective_chat.id, text=greetings.get(language_code))
    return GET_SYMPTOMS

async def handle_survey_response(update: Update, context: ContextTypes.DEFAULT_TYPE) -> int:
    language = context.user_data.get("language", "en")

    if context.user_data.get("asked_duration"):
        final_msgs = {
            "en": "Thank you. I have found a suitable doctor. [Book your appointment](http://172.18.168.41:63342/index.html)",
            "hi": "धन्यवाद। आपको एक डॉक्टर मिल गया है। [अपनी नियुक्ति बुक करें](http://172.18.168.41:63342/index.html)",
            "te": "ధన్యవాదాలు. మీకు ఒక వైద్యుడు కనిపెట్టారు. [నియామకాన్ని బుక్ చేయండి](http://172.18.168.41:63342/index.html)",
        }
        await update.message.reply_text(final_msgs.get(language), parse_mode='Markdown')
        return ConversationHandler.END
    else:
        context.user_data["asked_duration"] = True
        duration_prompts = {
            "en": "How long have you had this symptom?",
            "hi": "आपको यह लक्षण कब से हैं?",
            "te": "ఈ లక్షణం మీరు ఎంత కాలంగా కలిగి ఉన్నారు?",
        }
        await update.message.reply_text(duration_prompts.get(language))
        return GET_DURATION

def main():
    application = Application.builder().token("8342010606:AAFxgztcJ-VrVtrhv7YLVk8qJT4mzZhOeRI").build()

    conv_handler = ConversationHandler(
        entry_points=[CommandHandler("start", start)],
        states={
            SELECT_LANGUAGE: [CallbackQueryHandler(language_choice)],
            GET_SYMPTOMS: [MessageHandler(filters.TEXT & ~filters.COMMAND, handle_survey_response)],
            GET_DURATION: [MessageHandler(filters.TEXT & ~filters.COMMAND, handle_survey_response)],
        },
        fallbacks=[CommandHandler("start", start)],
    )

    application.add_handler(conv_handler)

    print("Bot started...")
    application.run_polling()

if __name__ == "__main__":
    main()

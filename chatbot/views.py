
import os
import json

from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_POST
from django.views.decorators.csrf import ensure_csrf_cookie

from dotenv import load_dotenv
from google import genai

from .models import Conversation, ChatMessage


load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")


# LOGIN PAGE
def login_view(request):

    if request.user.is_authenticated:
        return redirect("home")

    error = ""

    if request.method == "POST":

        username = request.POST.get("username", "").strip()
        password = request.POST.get("password", "")

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is not None:
            login(request, user)
            return redirect("home")

        error = "Invalid username or password."

    return render(request, "chatbot/login.html", {
        "error": error
    })


# SIGNUP PAGE
def signup_view(request):

    if request.user.is_authenticated:
        return redirect("home")

    error = ""

    if request.method == "POST":

        username = request.POST.get("username", "").strip()
        email = request.POST.get("email", "").strip()
        password = request.POST.get("password", "")
        confirm_password = request.POST.get("confirm_password", "")

        if not username or not email or not password:
            error = "All fields are required."

        elif password != confirm_password:
            error = "Passwords do not match."

        elif User.objects.filter(username=username).exists():
            error = "Username already exists."

        elif User.objects.filter(email=email).exists():
            error = "Email already registered."

        elif len(password) < 8:
            error = "Password must contain at least 8 characters."

        else:
            User.objects.create_user(
                username=username,
                email=email,
                password=password
            )

            return redirect("login")

    return render(request, "chatbot/signup.html", {
        "error": error
    })


# LOGOUT
@require_POST
@login_required
def logout_view(request):

    logout(request)

    return redirect("login")


# HOME / DASHBOARD
@login_required
@ensure_csrf_cookie
def home(request):

    conversations = Conversation.objects.filter(
        user=request.user
    ).order_by("-updated_at")

    return render(request, "chatbot/index.html", {
        "conversations": conversations
    })


# CREATE NEW CHAT
@login_required
@require_POST
def create_chat(request):

    conversation = Conversation.objects.create(
        user=request.user,
        title="New Chat"
    )

    return JsonResponse({
        "conversation_id": conversation.id,
        "title": conversation.title
    })


# CHAT WITH GEMINI
@login_required
@require_POST
def chat_api(request):

    try:

        data = json.loads(request.body)

        user_message = data.get("message", "").strip()
        conversation_id = data.get("conversation_id")

        if not user_message or not conversation_id:
            return JsonResponse({
                "error": "Message and conversation are required."
            }, status=400)

        conversation = get_object_or_404(
            Conversation,
            id=conversation_id,
            user=request.user
        )

        if not API_KEY:
            return JsonResponse({
                "error": "Gemini API key is missing."
            }, status=500)

        previous_messages = conversation.messages.order_by(
            "created_at"
        )

        history = []

        for item in previous_messages:

            history.append({
                "role": "user" if item.role == "user" else "model",
                "parts": [{"text": item.message}]
            })

        client = genai.Client(api_key=API_KEY)

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=history + [
                {
                    "role": "user",
                    "parts": [{"text": user_message}]
                }
            ],
            config={
                "system_instruction": (
                    "You are an AI Student Assistant. "
                    "Help students with studies, Python, programming, "
                    "web development, AI, machine learning and interview preparation. "
                    "Explain concepts in simple language."
                )
            }
        )

        ai_reply = response.text

        if not ai_reply:
            return JsonResponse({
                "error": "AI could not generate a response."
            }, status=500)

        ChatMessage.objects.create(
            conversation=conversation,
            role="user",
            message=user_message
        )

        ChatMessage.objects.create(
            conversation=conversation,
            role="assistant",
            message=ai_reply
        )

        if conversation.title == "New Chat":
            conversation.title = user_message[:50]

        conversation.save()

        return JsonResponse({
            "reply": ai_reply,
            "title": conversation.title
        })

    except Exception as e:

        print("Chatbot Error:", e)

        return JsonResponse({
            "error": "Something went wrong. Please try again."
        }, status=500)


# GET ALL CHAT HISTORY
@login_required
def chat_history(request):

    conversations = Conversation.objects.filter(
        user=request.user
    ).order_by("-updated_at")

    chat_data = []

    for conversation in conversations:

        chat_data.append({
            "id": conversation.id,
            "title": conversation.title
        })

    return JsonResponse({
        "conversations": chat_data
    })


# LOAD ONE CONVERSATION
@login_required
def load_conversation(request, conversation_id):

    conversation = get_object_or_404(
        Conversation,
        id=conversation_id,
        user=request.user
    )

    messages = conversation.messages.order_by("created_at")

    message_data = []

    for item in messages:

        message_data.append({
            "role": item.role,
            "message": item.message
        })

    return JsonResponse({
        "conversation_id": conversation.id,
        "title": conversation.title,
        "messages": message_data
    })


# DELETE ONE CONVERSATION
@login_required
@require_POST
def delete_conversation(request, conversation_id):

    conversation = get_object_or_404(
        Conversation,
        id=conversation_id,
        user=request.user
    )

    conversation.delete()

    return JsonResponse({
        "message": "Conversation deleted successfully."
    })

# RENAME ONE CONVERSATION
@login_required
@require_POST
def rename_conversation(request, conversation_id):

    try:
        data = json.loads(request.body)

        new_title = data.get("title", "").strip()

        if not new_title:
            return JsonResponse({
                "error": "Chat title cannot be empty."
            }, status=400)

        if len(new_title) > 200:
            return JsonResponse({
                "error": "Chat title must be under 200 characters."
            }, status=400)

        conversation = get_object_or_404(
            Conversation,
            id=conversation_id,
            user=request.user
        )

        conversation.title = new_title
        conversation.save()

        return JsonResponse({
            "message": "Chat renamed successfully.",
            "title": conversation.title
        })

    except json.JSONDecodeError:
        return JsonResponse({
            "error": "Invalid request data."
        }, status=400)

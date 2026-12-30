
from django.urls import path
from . import views

urlpatterns = [

    # Authentication
    path('login/', views.login_view, name='login'),
    path('signup/', views.signup_view, name='signup'),
    path('logout/', views.logout_view, name='logout'),

    # Dashboard
    path('', views.home, name='home'),

    # Chat functionality
    path('create-chat/', views.create_chat, name='create_chat'),
    path('chat/', views.chat_api, name='chat'),
    path('history/', views.chat_history, name='history'),

    # Individual conversations
    path(
        'conversation/<int:conversation_id>/',
        views.load_conversation,
        name='load_conversation'
    ),

    path(
        'delete-chat/<int:conversation_id>/',
        views.delete_conversation,
        name='delete_conversation'
    ),
    path(
        'rename-chat/<int:conversation_id>/',
        views.rename_conversation,
        name='rename_conversation'
    ),

]

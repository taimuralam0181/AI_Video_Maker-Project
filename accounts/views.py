from django.contrib import messages
from django.contrib.auth.mixins import LoginRequiredMixin
from django.shortcuts import redirect, render
from django.views import View
from django.views.generic import TemplateView

from videos.models import VideoProject

from .forms import UserRegisterForm


def home(request):
    """Public landing page. Authenticated users jump straight to their dashboard."""
    if request.user.is_authenticated:
        return redirect('videos:dashboard')
    return render(request, 'home.html')


class RegisterView(View):
    template_name = 'accounts/register.html'

    def get(self, request):
        return render(request, self.template_name, {'form': UserRegisterForm()})

    def post(self, request):
        form = UserRegisterForm(request.POST)
        if form.is_valid():
            user = form.save()
            messages.success(request, f'Account created successfully for {user.username}.')
            return redirect('accounts:login')
        messages.error(request, 'Please correct the errors below and try again.')
        return render(request, self.template_name, {'form': form})


class ProfileView(LoginRequiredMixin, TemplateView):
    template_name = 'accounts/profile.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        projects = VideoProject.objects.filter(user=self.request.user)
        context['total_projects'] = projects.count()
        context['completed_projects'] = projects.filter(status=VideoProject.Status.COMPLETED).count()
        context['processing_projects'] = projects.filter(status=VideoProject.Status.PROCESSING).count()
        return context

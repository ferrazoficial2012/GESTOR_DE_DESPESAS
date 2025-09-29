from django.contrib import admin
from django.urls import path, include
from rest_framework import routers
from finances.views import TransactionViewSet, MainView

router = routers.DefaultRouter()
router.register(r'transactions', TransactionViewSet)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('', MainView.as_view(), name='main'),
]
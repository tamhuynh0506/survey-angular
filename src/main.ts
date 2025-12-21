import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { App } from '@/app/app';
import { appInterceptor } from '@/app/interceptors/app.interceptor';
import { routes } from '@/app/app.routes';
import { authInitializer } from '@/app/initializers/auth.initializer';
import { provideAppInitializer } from '@angular/core';
import { AuthService } from '@/app/services/auth.service';

bootstrapApplication(App, {
  providers: [
    provideHttpClient(
      withInterceptors([appInterceptor])
    ),

    {
      provide: provideAppInitializer,
      useFactory: authInitializer,
      deps: [AuthService],
      multi: true
    },

    provideRouter(routes)
  ]
});

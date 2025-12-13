import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { App } from '@/app/app';
import { AppInterceptor } from '@/app/interceptors/app.interceptor';
import { routes } from '@/app/app.routes';

bootstrapApplication(App, {
  providers: [
    provideHttpClient(
      withInterceptorsFromDi()
    ),
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AppInterceptor,
      multi: true
    },
    provideRouter(routes)
  ]
});

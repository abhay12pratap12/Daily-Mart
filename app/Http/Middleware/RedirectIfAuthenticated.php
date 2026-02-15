<?php

namespace App\Http\Middleware;

use Illuminate\Auth\Middleware\RedirectIfAuthenticated as Middleware;
use Illuminate\Support\Facades\Auth;
use Closure;

class RedirectIfAuthenticated extends Middleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @param  string|null  $guard
     * @return mixed
     */

public function handle(\Illuminate\Http\Request $request, \Closure $next, string ...$guards): \Symfony\Component\HttpFoundation\Response
{
    foreach ($guards as $guard) {
        if (\Illuminate\Support\Facades\Auth::guard($guard)->check()) {
            return redirect('/');
        }
    }

    return $next($request);
}
}

<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SmsService
{
    /**
     * Send SMS using a free SMS service (for development)
     */
    public static function sendSMS(string $mobile, string $message): bool
    {
        // Log the message for development
        Log::info("SMS to {$mobile}: {$message}");
        
        try {
            // Use Twilio for real SMS sending
            $twilio = new \Twilio\Rest\Client(
                config('services.twilio.sid'),
                config('services.twilio.token')
            );

            $twilio->messages->create(
                $mobile,
                [
                    'from' => config('services.twilio.from'),
                    'body' => $message
                ]
            );
            
            Log::info("SMS sent successfully to {$mobile}");
            return true;
            
        } catch (\Exception $e) {
            Log::error('SMS sending failed: ' . $e->getMessage());
            return false;
        }
    }
}

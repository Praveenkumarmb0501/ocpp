'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Logo } from '@/components/icons/logo';
import { useAuth } from '@/firebase';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  signInAnonymously,
} from 'firebase/auth';
import { Loader2, Check, ChevronsUpDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { countries } from '@/lib/countries';
import { cn } from '@/lib/utils';

const phoneFormSchema = z.object({
  phone: z.string().min(5, { message: 'Please enter a valid phone number.' }),
  country: z.string().min(1, { message: 'Please select a country.' }),
});

const otpFormSchema = z.object({
  otp: z.string().length(6, { message: 'OTP must be 6 digits.' }),
});

function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [confirmationResult, setConfirmationResult] =
    useState<ConfirmationResult | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [open, setOpen] = useState(false);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  const phoneForm = useForm<z.infer<typeof phoneFormSchema>>({
    resolver: zodResolver(phoneFormSchema),
    defaultValues: { phone: '', country: '+91' },
  });

  const otpForm = useForm<z.infer<typeof otpFormSchema>>({
    resolver: zodResolver(otpFormSchema),
    defaultValues: { otp: '' },
  });

  useEffect(() => {
    if (!auth) return;
  
    // This effect initializes reCAPTCHA and cleans it up.
    // The ref ensures we don't re-create it on every render.
    if (!recaptchaVerifierRef.current) {
      console.log("Initializing reCAPTCHA verifier...");
      recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
        'callback': () => {
          console.log("reCAPTCHA solved!");
        },
        'expired-callback': () => {
          console.log("reCAPTCHA expired. Please try again.");
          toast({
            variant: "destructive",
            title: "reCAPTCHA Expired",
            description: "Please try submitting your number again.",
          });
        }
      });
      recaptchaVerifierRef.current.render().catch(error => {
        console.error("reCAPTCHA render error:", error);
        toast({
          variant: "destructive",
          title: "Could not render reCAPTCHA",
          description: "Please refresh and try again. This may be a network issue.",
        });
      });
    }
  
    // Cleanup function to clear the verifier when the component unmounts.
    return () => {
      if (recaptchaVerifierRef.current) {
        console.log("Clearing reCAPTCHA verifier.");
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
        // Also clear the container from the DOM to be safe
        const container = document.getElementById('recaptcha-container');
        if (container) container.innerHTML = '';
      }
    };
  }, [auth, toast]);

  const onPhoneSubmit = async (data: z.infer<typeof phoneFormSchema>) => {
    setIsLoading(true);
    if (!auth || !recaptchaVerifierRef.current) {
      toast({
        variant: 'destructive',
        title: 'Authentication service not ready.',
        description: 'Please wait a moment and try again.'
      });
      setIsLoading(false);
      return;
    }
    try {
      const appVerifier = recaptchaVerifierRef.current;
      const fullPhoneNumber = `${data.country}${data.phone}`;
      console.log(`Attempting to sign in with phone number: ${fullPhoneNumber}`);
      const result = await signInWithPhoneNumber(
        auth,
        fullPhoneNumber,
        appVerifier
      );
      console.log('signInWithPhoneNumber successful, confirmation result received.');
      setConfirmationResult(result);
      setOtpSent(true);
      toast({
        title: 'OTP Sent',
        description: `An OTP has been sent to ${fullPhoneNumber}.`,
      });
    } catch (error: any) {
      console.error('Phone sign-in error:', error);
      toast({
        variant: 'destructive',
        title: 'Failed to send OTP',
        description:
          error.code === 'auth/invalid-phone-number' 
          ? 'The phone number is not valid.'
          : (error.message || 'Please check the number and try again.'),
      });
       // Reset the verifier on certain errors
       if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.render().catch(console.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const onOtpSubmit = async (data: z.infer<typeof otpFormSchema>) => {
    if (!confirmationResult) return;
    setIsLoading(true);
    try {
      await confirmationResult.confirm(data.otp);
      toast({
        title: 'Login Successful',
        description: 'You are being redirected to your dashboard.',
      });
      router.push('/dashboard');
    } catch (error: any) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: error.message || 'Invalid OTP or an error occurred.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnonymousSignIn = async () => {
    setIsLoading(true);
    if (!auth) return;
    try {
      await signInAnonymously(auth);
      toast({
        title: 'Login Successful',
        description: 'You are being redirected to your dashboard.',
      });
      router.push('/dashboard');
    } catch (error: any) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: 'Could not sign in anonymously.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const selectedCountryCode = phoneForm.watch('country');

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="flex justify-center items-center mb-4">
          <Logo className="w-10 h-10 text-primary" />
        </div>
        <CardTitle className="text-2xl">Welcome to AmpControl</CardTitle>
        <CardDescription>
          {otpSent
            ? 'Enter the OTP sent to your phone'
            : 'Select your country and enter your phone number to sign in.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!otpSent ? (
          <Form {...phoneForm}>
            <form
              onSubmit={phoneForm.handleSubmit(onPhoneSubmit)}
              className="space-y-4"
            >
              <FormField
                control={phoneForm.control}
                name="country"
                render={({ field }) => (
                  <FormItem className='flex flex-col'>
                    <FormLabel>Country</FormLabel>
                     <Popover open={open} onOpenChange={setOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={open}
                              className={cn(
                                "w-full justify-between",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value
                                ? `${countries.find(
                                    (country) => country.code === field.value
                                  )?.name} (${field.value})`
                                : "Select country"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[350px] p-0">
                           <Command
                             onValueChange={(value) => {
                               const selectedCountry = countries.find(c => c.name.toLowerCase() === value.toLowerCase());
                               if (selectedCountry) {
                                  phoneForm.setValue("country", selectedCountry.code);
                               }
                               setOpen(false);
                             }}
                           >
                            <CommandInput placeholder="Search country..." />
                            <CommandEmpty>No country found.</CommandEmpty>
                            <CommandGroup className="max-h-[200px] overflow-y-auto">
                              {countries.map((country) => (
                                <CommandItem
                                  value={country.name}
                                  key={country.code}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      country.code === field.value
                                        ? "opacity-100"
                                        : "opacity-0"
                                    )}
                                  />
                                  {country.name} ({country.code})
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={phoneForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                       <div className="flex items-center gap-2">
                        <div className="flex h-10 items-center rounded-md border border-input bg-background px-3">
                          <span className="text-sm text-muted-foreground">{selectedCountryCode}</span>
                        </div>
                        <Input
                          type="tel"
                          placeholder="123 456 7890"
                          {...field}
                          className="flex-1"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div id="recaptcha-container"></div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Send OTP
              </Button>
            </form>
          </Form>
        ) : (
          <Form {...otpForm}>
            <form
              onSubmit={otpForm.handleSubmit(onOtpSubmit)}
              className="space-y-4"
            >
              <FormField
                control={otpForm.control}
                name="otp"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>One-Time Password</FormLabel>
                    <FormControl>
                      <Input type="text" placeholder="123456" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Sign In
              </Button>
            </form>
          </Form>
        )}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              Or
            </span>
          </div>
        </div>
        <Button
          variant="secondary"
          className="w-full"
          onClick={handleAnonymousSignIn}
          disabled={isLoading}
        >
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Continue Anonymously
        </Button>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      {isClient ? <LoginForm /> : <Card className="w-full max-w-md h-[580px] animate-pulse" />}
    </div>
  );
}

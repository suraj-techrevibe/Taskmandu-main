import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BellRing, Check, Loader2, Mail, Send, Smartphone } from 'lucide-react';
import { listUsers } from '../../services/access';
import { getPushStats, sendBroadcast, type PushStats } from '../../services/notification';
import { toast } from '../../services/toast';
import type { ManagedUser } from '../../types';
import RecipientPicker from './RecipientPicker';
import { NOTIFICATION_TYPES, broadcastSchema, type BroadcastFormValues } from './broadcast.schema';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { Label } from '@/src/components/ui/label';
import { Switch } from '@/src/components/ui/switch';
import { Badge } from '@/src/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/src/components/ui/alert';
import { Separator } from '@/src/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/src/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';

const DEFAULT_VALUES: BroadcastFormValues = {
  title: '',
  message: '',
  type: 'hr',
  link: '',
  audience: 'all',
  userIds: [],
  push: true,
  email: false,
};

export default function NotificationComposer() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [stats, setStats] = useState<PushStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [userQuery, setUserQuery] = useState('');

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    trigger,
    formState: { errors, isValid },
  } = useForm<BroadcastFormValues>({
    resolver: zodResolver(broadcastSchema),
    mode: 'onTouched',
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [userList, pushStats] = await Promise.all([
          listUsers(),
          getPushStats().catch(() => null),
        ]);
        if (cancelled) return;
        setUsers(userList);
        setStats(pushStats);
      } catch {
        // Global error toast handles messaging
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const title = watch('title');
  const message = watch('message');
  const link = watch('link');
  const type = watch('type');
  const audience = watch('audience');
  const userIds = watch('userIds');
  const push = watch('push');
  const email = watch('email');

  const recipientCount = audience === 'all' ? users.length : userIds.length;
  const channelList = [
    'In-app',
    ...(push ? ['Push'] : []),
    ...(email ? ['Email'] : []),
  ].join(' · ');

  const handleSend = async (values: BroadcastFormValues) => {
    if (sending) return;

    setSending(true);
    try {
      const result = await sendBroadcast({
        title: values.title,
        message: values.message,
        type: values.type,
        audience: values.audience,
        userIds: values.audience === 'selected' ? values.userIds : undefined,
        channels: { inApp: true, push: values.push, email: values.email },
        link: values.link || null,
      });

      setLastResult(
        `Sent to ${result.recipients} recipient${result.recipients === 1 ? '' : 's'} — ` +
          `${result.delivered} queued, ${result.skipped} skipped by preferences.`,
      );
      toast.success('Notification dispatched');
      reset(DEFAULT_VALUES);
      setUserQuery('');

      const refreshed = await getPushStats().catch(() => null);
      if (refreshed) setStats(refreshed);
    } catch {
      // Global error toast handles messaging
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <form
      className="space-y-6"
      onSubmit={handleSubmit(handleSend)}
      onKeyDown={(event) => {
        // Keep Enter from implicitly submitting a broadcast typed into a text input.
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
          event.preventDefault();
        }
      }}
      noValidate
    >
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Send Notification</h2>
          <p className="max-w-2xl text-sm text-slate-500">
            Compose an in-app announcement and deliver it by web push, optionally with email.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success">
            <span className="tabular-nums">Push reachable: {stats?.subscribers ?? 0}</span>
          </Badge>
          {stats && !stats.enabled && <Badge variant="warning">Push not configured</Badge>}
        </div>
      </div>

      {lastResult && (
        <Alert variant="success">
          <Check className="h-4 w-4" />
          <AlertTitle>Dispatched</AlertTitle>
          <AlertDescription>{lastResult}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Left: compose */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Message</CardTitle>
              <CardDescription>What recipients see first. Keep the title under 60 characters.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="broadcast-title">
                    Title <span aria-hidden="true" className="text-rose-600">*</span>
                  </Label>
                  <span className="text-xs tabular-nums text-slate-400">{title.length}/200</span>
                </div>
                <Input
                  id="broadcast-title"
                  placeholder="e.g. Office closed on Friday"
                  maxLength={200}
                  aria-invalid={errors.title ? true : undefined}
                  aria-describedby={errors.title ? 'broadcast-title-error' : undefined}
                  {...register('title')}
                />
                {errors.title && (
                  <p id="broadcast-title-error" className="text-xs text-rose-600">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="broadcast-message">
                    Message <span aria-hidden="true" className="text-rose-600">*</span>
                  </Label>
                  <span className="text-xs tabular-nums text-slate-400">{message.length}/2000</span>
                </div>
                <Textarea
                  id="broadcast-message"
                  placeholder="Write the notification body…"
                  maxLength={2000}
                  rows={4}
                  aria-invalid={errors.message ? true : undefined}
                  aria-describedby={errors.message ? 'broadcast-message-error' : undefined}
                  {...register('message')}
                />
                {errors.message && (
                  <p id="broadcast-message-error" className="text-xs text-rose-600">
                    {errors.message.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="broadcast-type">Category</Label>
                  <Controller
                    control={control}
                    name="type"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="broadcast-type" className="capitalize">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                          {NOTIFICATION_TYPES.map((option) => (
                            <SelectItem key={option} value={option} className="capitalize">
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="broadcast-link">Link (optional)</Label>
                  <Input
                    id="broadcast-link"
                    maxLength={1000}
                    placeholder="/dashboard"
                    inputMode="url"
                    aria-invalid={errors.link ? true : undefined}
                    aria-describedby={errors.link ? 'broadcast-link-error' : undefined}
                    {...register('link')}
                  />
                  {errors.link && (
                    <p id="broadcast-link-error" className="text-xs text-rose-600">
                      {errors.link.message}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Channels</CardTitle>
              <CardDescription>
                Every broadcast is saved in-app. Add push and email delivery as needed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-slate-100">
                <div className="flex items-center gap-4 py-4">
                  <BellRing className="h-5 w-5 shrink-0 text-indigo-600" />
                  <div className="flex-1 space-y-1">
                    <Label>In-app</Label>
                    <p className="text-sm text-slate-500">
                      Always on. Notifications are stored and shown in the workspace.
                    </p>
                  </div>
                  <Switch checked disabled aria-label="In-app notifications are always on" />
                </div>

                <div className="flex items-center gap-4 py-4">
                  <Smartphone className="h-5 w-5 shrink-0 text-amber-600" />
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="broadcast-push" className="cursor-pointer">
                      Web push
                    </Label>
                    <p className="text-sm text-slate-500">
                      Reach subscribed browsers, even when the workspace is closed.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="success">{stats?.subscribers ?? 0} subscribed</Badge>
                    <Controller
                      control={control}
                      name="push"
                      render={({ field }) => (
                        <Switch
                          id="broadcast-push"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          onBlur={field.onBlur}
                        />
                      )}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-4 py-4">
                  <Mail className="h-5 w-5 shrink-0 text-emerald-600" />
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="broadcast-email" className="cursor-pointer">
                      Email
                    </Label>
                    <p className="text-sm text-slate-500">
                      Send the same message to each recipient&apos;s inbox.
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="email"
                    render={({ field }) => (
                      <Switch
                        id="broadcast-email"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        onBlur={field.onBlur}
                      />
                    )}
                  />
                </div>
              </div>

              <p className="pt-3 text-xs text-slate-500">
                Workflow recipients are automatically skipped when they have opted out of a
                channel.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Audience</CardTitle>
              <CardDescription>
                Send to everyone, or choose specific recipients.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Controller
                control={control}
                name="audience"
                render={({ field }) => (
                  <RadioGroup
                    value={field.value}
                    onValueChange={(value) => {
                      field.onChange(value);
                      void trigger('userIds');
                    }}
                    onBlur={field.onBlur}
                    className="grid gap-2 sm:grid-cols-2"
                  >
                    <label
                      htmlFor="audience-all"
                      className="flex cursor-pointer items-center gap-3 rounded-md border border-slate-200 p-3.5"
                    >
                      <RadioGroupItem id="audience-all" value="all" />
                      <span className="space-y-0.5">
                        <span className="block text-sm font-medium text-slate-900">All users</span>
                        <span className="block text-xs text-slate-500">
                          Every active workspace account
                        </span>
                      </span>
                    </label>
                    <label
                      htmlFor="audience-selected"
                      className="flex cursor-pointer items-center gap-3 rounded-md border border-slate-200 p-3.5"
                    >
                      <RadioGroupItem id="audience-selected" value="selected" />
                      <span className="space-y-0.5">
                        <span className="block text-sm font-medium text-slate-900">
                          Selected users
                        </span>
                        <span className="block text-xs text-slate-500">
                          {userIds.length} selected
                        </span>
                      </span>
                    </label>
                  </RadioGroup>
                )}
              />

              {audience === 'selected' && (
                <div className="space-y-2">
                  <RecipientPicker
                    users={users}
                    selectedIds={userIds}
                    onChange={(ids) =>
                      setValue('userIds', ids, { shouldValidate: true, shouldDirty: true })
                    }
                    query={userQuery}
                    onQuery={setUserQuery}
                  />
                  {errors.userIds && (
                    <p className="text-xs text-rose-600">{errors.userIds.message}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: delivery summary */}
        <aside className="lg:sticky lg:top-8">
          <Card>
            <CardHeader>
              <CardTitle>Delivery summary</CardTitle>
              <CardDescription>Preview and send.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Preview
                </p>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-white">
                      <BellRing className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {title.trim() || 'Notification title'}
                      </p>
                      <p className="truncate text-xs text-slate-500">Taskmandu · now</p>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {type}
                    </Badge>
                  </div>
                  <p className="mt-2 line-clamp-3 break-words text-sm text-slate-600">
                    {message.trim() || 'Your message will appear here.'}
                  </p>
                  {link.trim() && (
                    <p className="mt-1 truncate text-xs font-medium text-indigo-600">
                      {link.trim()}
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              <dl className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Audience</dt>
                  <dd className="font-medium text-slate-900">
                    {audience === 'all' ? 'All users' : `${userIds.length} selected`}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Recipients</dt>
                  <dd className="font-medium tabular-nums text-slate-900">{recipientCount}</dd>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <dt className="text-slate-500">Channels</dt>
                  <dd className="text-right font-medium text-slate-900">{channelList}</dd>
                </div>
              </dl>

              {!stats?.enabled && (
                <p className="text-xs text-amber-700">
                  Push looks unconfigured on the server. In-app and email delivery still work.
                </p>
              )}

              <Button type="submit" disabled={sending || !isValid} className="w-full">
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{sending ? 'Dispatching…' : 'Send Notification'}</span>
              </Button>

              {!isValid && (
                <p className="text-xs text-slate-500">
                  Title, message and audience are required to send.
                </p>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </form>
  );
}

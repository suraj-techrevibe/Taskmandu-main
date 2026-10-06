import React, { useEffect, useState } from 'react';
import { Bell, Loader2, Mail, Save, Volume2, VolumeX } from 'lucide-react';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences as NPrefs,
} from '../../services/notification';
import { toast } from '../../services/toast';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Label } from '@/src/components/ui/label';
import { Switch } from '@/src/components/ui/switch';

type SaveState = 'idle' | 'unchanged' | 'dirty' | 'saved';

const CHANNEL_META = [
  {
    key: 'inApp' as const,
    title: 'In-app',
    description: 'Show notifications in the bell panel.',
    icon: Bell,
    iconClass: 'bg-indigo-50 text-indigo-600',
  },
  {
    key: 'email' as const,
    title: 'Email',
    description: 'Send a copy to your inbox.',
    icon: Mail,
    iconClass: 'bg-emerald-50 text-emerald-600',
  },
] as const;

function typeLabel(type: string): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

export default function NotificationPreferences() {
  const [prefs, setPrefs] = useState<NPrefs | null>(null);
  const [savedPrefs, setSavedPrefs] = useState<NPrefs | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const fetched = await getNotificationPreferences();
        if (cancelled) return;
        setPrefs(fetched);
        setSavedPrefs(fetched);
      } catch {
        if (!cancelled) toast.error('Failed to load preferences');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const dirty =
    prefs !== null &&
    savedPrefs !== null &&
    (prefs.soundEnabled !== savedPrefs.soundEnabled ||
      prefs.channels.inApp !== savedPrefs.channels.inApp ||
      prefs.channels.email !== savedPrefs.channels.email ||
      Object.entries(prefs.types).some(
        ([key, value]) => Boolean(value) !== Boolean(savedPrefs.types[key]),
      ));

  const handleChannelChange = (key: 'inApp' | 'email', checked: boolean) => {
    setPrefs((current) =>
      current ? { ...current, channels: { ...current.channels, [key]: checked } } : current,
    );
    setSaveState('dirty');
  };

  const handleTypeChange = (type: string, checked: boolean) => {
    setPrefs((current) =>
      current ? { ...current, types: { ...current.types, [type]: checked } } : current,
    );
    setSaveState('dirty');
  };

  const handleSoundChange = (checked: boolean) => {
    setPrefs((current) => (current ? { ...current, soundEnabled: checked } : current));
    setSaveState('dirty');
  };

  const handleSave = async () => {
    if (!prefs || saving) return;
    setSaving(true);
    try {
      const updated = await updateNotificationPreferences({
        channels: { inApp: prefs.channels.inApp, email: prefs.channels.email },
        types: prefs.types,
        soundEnabled: prefs.soundEnabled,
      });
      setPrefs((current) =>
        current
          ? {
              ...current,
              channels: {
                ...current.channels,
                inApp: updated.channels.inApp,
                email: updated.channels.email,
              },
              types: updated.types,
              soundEnabled: updated.soundEnabled,
            }
          : current,
      );
      setSavedPrefs(updated);
      setSaveState('saved');
      toast.success('Preferences saved');
    } catch {
      toast.error('Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!prefs) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Notification Preferences</h2>
          <p className="text-sm text-slate-500">
            Choose the channels, categories, and sounds used for workspace notifications.
          </p>
        </div>
        {!dirty && saveState === 'saved' && (
          <Badge variant="success" className="self-start">
            Saved
          </Badge>
        )}
        {!dirty && saveState === 'dirty' && (
          <Badge variant="warning" className="self-start">
            Unsaved changes
          </Badge>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Channels</CardTitle>
          <CardDescription>In-app and email changes apply when you save below.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-slate-100">
            {CHANNEL_META.map((channel) => {
              const Icon = channel.icon;
              return (
                <div key={channel.key} className="flex items-center gap-4 py-4">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${channel.iconClass}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <Label htmlFor={`pref-channel-${channel.key}`} className="cursor-pointer">
                      {channel.title}
                    </Label>
                    <p className="text-sm text-slate-500">{channel.description}</p>
                  </div>
                  <Switch
                    id={`pref-channel-${channel.key}`}
                    checked={prefs.channels[channel.key]}
                    onCheckedChange={(checked) => handleChannelChange(channel.key, checked)}
                  />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Categories</CardTitle>
          <CardDescription>
            You can still receive some account and security messages when a category is off.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-slate-100">
            {Object.entries(prefs.types).map(([notificationType, enabled]) => (
              <div key={notificationType} className="flex items-center gap-4 py-3.5">
                <div className="flex-1">
                  <Label htmlFor={`pref-type-${notificationType}`} className="cursor-pointer capitalize">
                    {typeLabel(notificationType)}
                  </Label>
                </div>
                <Switch
                  id={`pref-type-${notificationType}`}
                  checked={Boolean(enabled)}
                  onCheckedChange={(checked) => handleTypeChange(notificationType, checked)}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sound</CardTitle>
          <CardDescription>Control the workspace notification tone.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 py-1">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600">
              {prefs.soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </div>
            <div className="flex-1 space-y-1">
              <Label htmlFor="pref-sound" className="cursor-pointer">
                Notification sound
              </Label>
              <p className="text-sm text-slate-500">Play a tone when a notification arrives.</p>
            </div>
            <Switch
              id="pref-sound"
              checked={prefs.soundEnabled}
              onCheckedChange={handleSoundChange}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
        {dirty && <p className="text-xs text-slate-500">You have unsaved changes.</p>}
        <Button onClick={() => void handleSave()} disabled={saving || !dirty} className="sm:w-auto">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {!saving && <Save className="h-4 w-4" />}
          <span>{saving ? 'Saving…' : 'Save preferences'}</span>
        </Button>
      </div>
    </div>
  );
}

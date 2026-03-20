"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { PlusIcon, PencilIcon, Trash2Icon, UserIcon } from "lucide-react"
import type { Recipient } from "@/lib/storage/types"
import { RecipientForm } from "./RecipientForm"

const MAX_RECIPIENTS = 10

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

interface RecipientListProps {
  recipients: Recipient[]
  onChange: (recipients: Recipient[]) => void
}

export function RecipientList({ recipients, onChange }: RecipientListProps) {
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingRecipient, setEditingRecipient] = React.useState<Recipient | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<Recipient | null>(null)

  const handleAdd = () => {
    setEditingRecipient(null)
    setFormOpen(true)
  }

  const handleEdit = (recipient: Recipient) => {
    setEditingRecipient(recipient)
    setFormOpen(true)
  }

  const handleSave = (data: Omit<Recipient, "id">) => {
    if (editingRecipient) {
      onChange(
        recipients.map((r) =>
          r.id === editingRecipient.id ? { ...data, id: editingRecipient.id } : r
        )
      )
    } else {
      const newRecipient: Recipient = {
        ...data,
        id: crypto.randomUUID(),
      }
      onChange([...recipients, newRecipient])
    }
  }

  const handleDeleteConfirm = () => {
    if (deleteTarget) {
      onChange(recipients.filter((r) => r.id !== deleteTarget.id))
      setDeleteTarget(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Recipients</CardTitle>
            <CardDescription>
              Manage the recipients of your gifting strategy (max {MAX_RECIPIENTS}).
            </CardDescription>
          </div>
          {recipients.length < MAX_RECIPIENTS && (
            <Button size="sm" onClick={handleAdd}>
              <PlusIcon data-icon="inline-start" />
              Add Recipient
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {recipients.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center">
            <UserIcon className="mb-3 size-10 text-muted-foreground" />
            <p className="text-sm font-medium text-muted-foreground">
              No recipients yet — add one to get started
            </p>
            <Button variant="outline" size="sm" className="mt-4" onClick={handleAdd}>
              <PlusIcon data-icon="inline-start" />
              Add Recipient
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {recipients.map((recipient) => (
              <div
                key={recipient.id}
                className="flex items-start justify-between rounded-lg border p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{recipient.name}</p>
                  <p className="text-sm capitalize text-muted-foreground">
                    {recipient.relationship} · Age {recipient.age}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Income: {currencyFormatter.format(recipient.annualIncome)} ·{" "}
                    <span className="capitalize">{recipient.filingStatus}</span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Assets: {currencyFormatter.format(recipient.existingAssets)}
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    Gift: {currencyFormatter.format(recipient.annualGiftAmount)}/yr
                  </p>
                </div>
                <div className="ml-2 flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleEdit(recipient)}
                    aria-label={`Edit ${recipient.name}`}
                  >
                    <PencilIcon className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setDeleteTarget(recipient)}
                    aria-label={`Remove ${recipient.name}`}
                  >
                    <Trash2Icon className="size-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {recipients.length >= MAX_RECIPIENTS && (
          <p className="mt-3 text-sm text-muted-foreground">
            Maximum of {MAX_RECIPIENTS} recipients reached.
          </p>
        )}
      </CardContent>

      {/* Add/Edit Dialog */}
      <RecipientForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSave={handleSave}
        editingRecipient={editingRecipient}
      />

      {/* Remove Confirmation Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Recipient</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" type="button" />}>
              Cancel
            </DialogClose>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

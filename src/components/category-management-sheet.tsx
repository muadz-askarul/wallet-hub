import { useState } from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db, type Category } from "@/lib/db"
import {
  nextCategoryOrder,
  sortCategoriesByOrder,
} from "@/lib/utils/category-order"
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Plus, Pencil, Trash2, X, GripVertical, Check } from "lucide-react"
import { cn } from "@/lib/utils"

const COMMON_ICONS = [
  "🛍️",
  "🛒",
  "📋",
  "🏥",
  "💄",
  "🍜",
  "🍿",
  "☕",
  "🚗",
  "👗",
  "📚",
  "🏠",
  "🎁",
  "📦",
  "💼",
  "💵",
  "🎓",
  "🎉",
  "💰",
  "🍕",
  "🎮",
  "✈️",
  "🏋️",
  "🎵",
  "💊",
  "🐾",
  "🌱",
  "🔧",
  "💻",
  "📱",
]

const PRESET_COLORS = [
  "#ef444450",
  "#f9731650",
  "#f59e0b50",
  "#eab30850",
  "#84cc1650",
  "#10b98150",
  "#14b8a650",
  "#06b6d450",
  "#3b82f650",
  "#6366f150",
  "#8b5cf650",
  "#a855f750",
  "#ec489950",
  "#f43f5e50",
  "#6b728050",
]

interface CategoryFormData {
  name: string
  type: "income" | "expense"
  icon: string
  color: string
}

const defaultForm = (): CategoryFormData => ({
  name: "",
  type: "expense",
  icon: "📦",
  color: "#6b7280",
})

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// ─── Sortable Category Row ────────────────────────────────────────────────────

interface SortableCategoryRowProps {
  category: Category
  orderMode: boolean
  onEdit: () => void
  onDelete: () => void
}

function SortableCategoryRow({
  category,
  orderMode,
  onEdit,
  onDelete,
}: SortableCategoryRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 1 : undefined,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 rounded-xl border px-4 py-3",
        isDragging && "bg-card shadow-md"
      )}
    >
      {orderMode && (
        <button
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${category.name}`}
          className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-5" />
        </button>
      )}
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-full text-xl"
        style={{
          backgroundColor: category.color ? `${category.color}` : "#6b728066",
        }}
      >
        {category.icon || "📦"}
      </div>
      <span className="flex-1 font-medium">{category.name}</span>
      {!orderMode && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground"
            onClick={onEdit}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="size-4" />
          </Button>
        </>
      )}
    </div>
  )
}

// ─── Main Sheet ───────────────────────────────────────────────────────────────

export function CategoryManagementSheet({ open, onOpenChange }: Props) {
  const [tab, setTab] = useState<"expense" | "income">("expense")
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [form, setForm] = useState<CategoryFormData>(defaultForm())
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [orderMode, setOrderMode] = useState(false)

  const categories = useLiveQuery(
    () =>
      db.categories
        .where("type")
        .equals(tab)
        .toArray()
        .then(sortCategoriesByOrder),
    [tab],
    []
  )

  // DnD sensors — pointer + touch, matching the wallet page
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    })
  )

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = categories.findIndex((c) => c.id === active.id)
    const newIndex = categories.findIndex((c) => c.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = arrayMove(categories, oldIndex, newIndex)
    await Promise.all(
      reordered.map((category, i) =>
        db.categories.update(category.id, { order: i })
      )
    )
  }

  const openAdd = () => {
    setEditing(null)
    setForm({ ...defaultForm(), type: tab })
    setFormOpen(true)
  }

  const openEdit = (cat: Category) => {
    setEditing(cat)
    setForm({
      name: cat.name,
      type: cat.type,
      icon: cat.icon || "📦",
      color: cat.color || "#6b7280",
    })
    setFormOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) return
    if (editing) {
      await db.categories.update(editing.id, {
        name: form.name.trim(),
        icon: form.icon,
        color: form.color,
      })
    } else {
      const sameType = await db.categories
        .where("type")
        .equals(form.type)
        .toArray()
      await db.categories.add({
        id: crypto.randomUUID(),
        name: form.name.trim(),
        type: form.type,
        icon: form.icon,
        color: form.color,
        order: nextCategoryOrder(sameType),
      })
    }
    setFormOpen(false)
  }

  const handleDelete = async () => {
    if (!deletingId) return
    await db.categories.delete(deletingId)
    setDeletingId(null)
  }

  return (
    <>
      <Drawer
        open={open}
        onOpenChange={(next) => {
          if (!next) setOrderMode(false)
          onOpenChange(next)
        }}
      >
        <DrawerContent className="flex max-h-[90dvh] flex-col">
          <DrawerHeader className="border-b text-left">
            <div className="flex items-center justify-between">
              <DrawerTitle>Categories</DrawerTitle>
              <div className="flex items-center gap-1">
                {categories.length > 1 && (
                  <Button
                    variant={orderMode ? "default" : "ghost"}
                    size={orderMode ? "sm" : "icon"}
                    className={orderMode ? "h-8 px-2 text-xs" : undefined}
                    onClick={() => setOrderMode((prev) => !prev)}
                  >
                    {orderMode ? (
                      <>
                        <Check className="mr-1 size-4" />
                        Done
                      </>
                    ) : (
                      <>
                        <GripVertical className="size-4" />
                        <span className="sr-only">Reorder categories</span>
                      </>
                    )}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onOpenChange(false)}
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>

            {/* Type Tab */}
            <div className="mt-3 flex rounded-lg border p-1">
              {(["expense", "income"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={cn(
                    "flex-1 rounded-md py-1.5 text-sm font-medium capitalize transition-colors",
                    tab === t
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </DrawerHeader>

          {/* Category List */}
          <div className="flex-1 overflow-y-auto p-4">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={categories.map((c) => c.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {categories.map((cat) => (
                    <SortableCategoryRow
                      key={cat.id}
                      category={cat}
                      orderMode={orderMode}
                      onEdit={() => openEdit(cat)}
                      onDelete={() => setDeletingId(cat.id)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>

          {/* Add Button */}
          {!orderMode && (
            <div className="border-t p-4">
              <Button className="w-full" onClick={openAdd}>
                <Plus className="mr-2 size-4" />
                Add Category
              </Button>
            </div>
          )}
        </DrawerContent>
      </Drawer>

      {/* Add / Edit Form Sheet */}
      <Drawer open={formOpen} onOpenChange={setFormOpen}>
        <DrawerContent>
          <DrawerHeader className="border-b text-left">
            <DrawerTitle>
              {editing ? "Edit Category" : "Add Category"}
            </DrawerTitle>
          </DrawerHeader>
          <div className="space-y-5 p-4 pb-8">
            {/* Name */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Name</label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Category name"
              />
            </div>

            {/* Icon Picker */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Icon</label>
              <div className="grid grid-cols-10 gap-1">
                {COMMON_ICONS.map((icon) => (
                  <button
                    key={icon}
                    onClick={() => setForm({ ...form, icon })}
                    className={cn(
                      "flex size-9 items-center justify-center rounded-lg text-xl transition-colors",
                      form.icon === icon
                        ? "bg-primary/20 ring-2 ring-primary"
                        : "hover:bg-muted"
                    )}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Picker */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Color</label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setForm({ ...form, color })}
                    className={cn(
                      "size-8 rounded-full transition-transform",
                      form.color === color &&
                        "scale-125 ring-2 ring-primary ring-offset-2"
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="flex items-center gap-3 rounded-xl border px-4 py-3">
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-xl"
                style={{ backgroundColor: `${form.color}` }}
              >
                {form.icon}
              </div>
              <span className="font-medium">{form.name || "Preview"}</span>
            </div>

            <Button
              className="w-full"
              onClick={handleSave}
              disabled={!form.name.trim()}
            >
              {editing ? "Save Changes" : "Add Category"}
            </Button>
          </div>
        </DrawerContent>
      </Drawer>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deletingId}
        onOpenChange={(o) => !o && setDeletingId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this category. Transactions linked to
              it will still exist but lose their category assignment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
              onClick={handleDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

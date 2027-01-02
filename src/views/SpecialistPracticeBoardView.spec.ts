import { fireEvent, render, screen, waitFor } from '@testing-library/vue'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SpecialistPracticeBoardView from './SpecialistPracticeBoardView.vue'
import type { PracticeBoard } from '../lib/api'
import {
  archivePracticeBoardItem,
  createPracticeBoard,
  createPracticeBoardItem,
  fetchPracticeBoardCapabilities,
  fetchPracticeBoardItems,
  fetchPracticeBoards,
  movePracticeBoardItem,
  updatePracticeBoard,
  updatePracticeBoardItem,
  type PracticeBoardCapabilities,
} from '../lib/specialistPracticeBoard'
import { useAuthStore } from '../stores/auth'

const mockToast = {
  success: vi.fn(),
}

vi.mock('../lib/specialistPracticeBoard', async (importOriginal) => ({
  ...await importOriginal<typeof import('../lib/specialistPracticeBoard')>(),
  archivePracticeBoardItem: vi.fn(),
  createPracticeBoard: vi.fn(),
  createPracticeBoardItem: vi.fn(),
  fetchPracticeBoardCapabilities: vi.fn(),
  fetchPracticeBoardItems: vi.fn(),
  fetchPracticeBoards: vi.fn(),
  movePracticeBoardItem: vi.fn(),
  updatePracticeBoard: vi.fn(),
  updatePracticeBoardItem: vi.fn(),
}))
vi.mock('../composables/useToast', () => ({
  useToast: () => mockToast,
}))

const mockedFetchPracticeBoards = vi.mocked(fetchPracticeBoards)
const mockedFetchCapabilities = vi.mocked(fetchPracticeBoardCapabilities)
const mockedFetchPracticeBoardItems = vi.mocked(fetchPracticeBoardItems)
const mockedCreatePracticeBoard = vi.mocked(createPracticeBoard)
const mockedUpdatePracticeBoard = vi.mocked(updatePracticeBoard)
const mockedCreatePracticeBoardItem = vi.mocked(createPracticeBoardItem)
const mockedMovePracticeBoardItem = vi.mocked(movePracticeBoardItem)
const mockedUpdatePracticeBoardItem = vi.mocked(updatePracticeBoardItem)
const mockedArchivePracticeBoardItem = vi.mocked(archivePracticeBoardItem)

function renderPracticeBoard(pinia = createPinia()) {
  return render(SpecialistPracticeBoardView, {
    global: {
      plugins: [pinia],
      stubs: {
        RouterLink: {
          template: '<a><slot /></a>',
        },
      },
    },
  })
}

function capabilities(overrides: Partial<PracticeBoardCapabilities> = {}): PracticeBoardCapabilities {
  return {
    policy_enabled: true,
    can_create_board: false,
    can_quick_add: true,
    effective_default_board_id: 1,
    writable_board_ids: [1],
    reason: 'BOARD_LIMIT_REACHED',
    ...overrides,
  }
}

function buildBoards() {
  return [
    { id: 1, title: 'Основна дошка', is_default: true },
    { id: 2, title: 'Дошка follow-up', is_default: false },
  ]
}

function buildColumns() {
  return {
    todo: [
      {
        id: 1,
        title: 'Todo task',
        description: 'Todo description',
        status: 'todo',
        created_at: '2026-04-18T10:00:00Z',
        updated_at: '2026-04-18T10:00:00Z',
      },
    ],
    in_progress: [],
    done: [],
  } as any
}

describe('SpecialistPracticeBoardView', () => {
  beforeEach(() => {
    mockedFetchPracticeBoards.mockReset()
    mockedFetchCapabilities.mockReset()
    mockedFetchCapabilities.mockImplementation(async () => {
      const boards: PracticeBoard[] = await mockedFetchPracticeBoards.mock.results.at(-1)?.value ?? []
      return capabilities({
        policy_enabled: false,
        can_create_board: true,
        effective_default_board_id: boards[0] ? Number(boards.find((board) => board.is_default)?.id ?? boards[0].id) : null,
        writable_board_ids: boards.map((board) => Number(board.id)),
        reason: null,
      })
    })
    mockedFetchPracticeBoardItems.mockReset()
    mockedCreatePracticeBoard.mockReset()
    mockedUpdatePracticeBoard.mockReset()
    mockedCreatePracticeBoardItem.mockReset()
    mockedMovePracticeBoardItem.mockReset()
    mockedUpdatePracticeBoardItem.mockReset()
    mockedArchivePracticeBoardItem.mockReset()
    mockToast.success.mockReset()
  })

  it('shows the START empty state without attempting a write', async () => {
    mockedFetchPracticeBoards.mockResolvedValue([])
    mockedFetchCapabilities.mockResolvedValue(capabilities({
      can_quick_add: false,
      effective_default_board_id: null,
      writable_board_ids: [],
      reason: 'PRACTICE_BOARD_READ_ONLY',
    }))

    renderPracticeBoard()
    expect(await screen.findByText('Дошки задач доступні на тарифі Pro')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Створити список|Зберегти/ })).not.toBeInTheDocument()
    expect(mockedFetchPracticeBoardItems).not.toHaveBeenCalled()
    expect(mockedCreatePracticeBoard).not.toHaveBeenCalled()
  })

  it('preserves historical START reads and reacts to effective entitlement changes', async () => {
    mockedFetchPracticeBoards.mockResolvedValue(buildBoards())
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())
    mockedFetchCapabilities
      .mockResolvedValueOnce(capabilities({ can_quick_add: false, writable_board_ids: [], reason: 'PRACTICE_BOARD_READ_ONLY' }))
      .mockResolvedValueOnce(capabilities())
    const pinia = createPinia()
    const auth = useAuthStore(pinia)
    renderPracticeBoard(pinia)

    expect(await screen.findByText('Todo task')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Редагувати назву' })).not.toBeInTheDocument()
    auth.$patch({ me: { access_state: 'OK', effective_entitlements: { plan: 'PRO' } } })
    expect(await screen.findByRole('button', { name: 'Редагувати назву' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Створити список' })).not.toBeInTheDocument()
    expect(mockedFetchCapabilities).toHaveBeenCalledTimes(2)
  })

  it('keeps reads available during a failed capabilities request and retries without writes', async () => {
    let fail!: (reason: Error) => void
    mockedFetchPracticeBoards.mockResolvedValue(buildBoards())
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())
    mockedFetchCapabilities
      .mockImplementationOnce(() => new Promise((_resolve, reject) => { fail = reject }))
      .mockResolvedValueOnce(capabilities())
    renderPracticeBoard()

    expect(await screen.findByText('Todo task')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Створити задачу' })).not.toBeInTheDocument()
    fail(new Error('Unavailable'))
    await fireEvent.click(await screen.findByRole('button', { name: 'Повторити перевірку' }))
    expect(await screen.findByRole('button', { name: 'Створити задачу' })).toBeInTheDocument()
    expect(mockedFetchCapabilities).toHaveBeenCalledTimes(2)
    expect(mockedCreatePracticeBoardItem).not.toHaveBeenCalled()
  })

  it.each([true, false])('uses the effective PRO default when stored default is %s', async (storedDefault) => {
    mockedFetchPracticeBoards.mockResolvedValue([
      { id: 1, title: 'Історичний список', is_default: false },
      { id: 2, title: 'Ефективний список', is_default: storedDefault },
    ])
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())
    mockedFetchCapabilities.mockResolvedValue(capabilities({
      effective_default_board_id: 2,
      writable_board_ids: [2],
    }))
    renderPracticeBoard()

    expect(await screen.findByRole('heading', { name: 'Ефективний список' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Створити задачу' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Створити список' })).not.toBeInTheDocument()
    await fireEvent.click(screen.getByRole('button', { name: 'Історичний список' }))
    expect(await screen.findByText('Todo task')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Редагувати назву' })).not.toBeInTheDocument()
    expect(mockedFetchCapabilities).toHaveBeenCalledTimes(1)
  })

  it('keeps a rejected historical board readable and the default board editable', async () => {
    mockedFetchPracticeBoards.mockResolvedValue(buildBoards())
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())
    mockedFetchCapabilities
      .mockResolvedValueOnce(capabilities({ writable_board_ids: [1, 2] }))
      .mockResolvedValueOnce(capabilities())
    mockedMovePracticeBoardItem.mockRejectedValue({
      response: { status: 403, data: { code: 'PRACTICE_BOARD_READ_ONLY' } },
    })

    renderPracticeBoard()
    await screen.findByText('Todo task')
    await fireEvent.click(screen.getByRole('button', { name: 'Дошка follow-up' }))
    await fireEvent.click(await screen.findByRole('button', { name: 'Взяти в роботу' }))

    expect(await screen.findByText('Дошка доступна лише для перегляду.')).toBeInTheDocument()
    expect(screen.getByText('Todo task')).toBeInTheDocument()
    for (const name of ['Створити задачу', 'Редагувати назву', 'Редагувати', 'Взяти в роботу', 'Видалити']) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
    }
    await fireEvent.click(screen.getByRole('button', { name: 'Деталі' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Todo description')
    await fireEvent.click(screen.getByRole('button', { name: 'Скасувати' }))
    await fireEvent.click(screen.getByRole('button', { name: 'Основна дошка' }))
    expect(await screen.findByRole('button', { name: 'Редагувати назву' })).toBeInTheDocument()
    expect(mockedMovePracticeBoardItem).toHaveBeenCalledTimes(1)
  })

  it('shows all ten boards and ignores stale item responses when switching quickly', async () => {
    const tenBoards = Array.from({ length: 10 }, (_, index) => ({
      id: index + 1,
      title: `Список ${index + 1}`,
      is_default: index === 0,
    }))
    let finishNinth!: (columns: ReturnType<typeof buildColumns>) => void
    mockedFetchPracticeBoards.mockResolvedValue(tenBoards)
    mockedFetchCapabilities.mockResolvedValue(capabilities({ writable_board_ids: tenBoards.map((board) => board.id) }))
    mockedFetchPracticeBoardItems.mockImplementation(async (boardId) => {
      if (boardId === '9') return new Promise((resolve) => { finishNinth = resolve })
      const columns = buildColumns()
      columns.todo[0].title = `Task from board ${boardId}`
      return columns
    })

    renderPracticeBoard()
    await screen.findByText('Task from board 1')
    expect(screen.getAllByRole('button', { name: /^Список \d+$/ })).toHaveLength(10)
    await fireEvent.click(screen.getByRole('button', { name: 'Список 9' }))
    await fireEvent.click(screen.getByRole('button', { name: 'Список 10' }))
    expect(await screen.findByText('Task from board 10')).toBeInTheDocument()
    finishNinth(buildColumns())
    await waitFor(() => {
      expect(screen.queryByText('Todo task')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Список 10' })).toHaveAttribute('aria-pressed', 'true')
    })
  })

  it('loads boards and resolves current board from default', async () => {
    mockedFetchPracticeBoards.mockResolvedValue(buildBoards() as any)
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())

    const { container } = renderPracticeBoard()

    expect(await screen.findByRole('heading', { level: 1, name: 'Завдання' })).toBeInTheDocument()
    expect(screen.getByText('ЗАВДАННЯ')).toBeInTheDocument()
    expect(
      screen.getByText('Наступні кроки, нагадування й задачі по клієнтах та сесіях — в одному місці.')
    ).toBeInTheDocument()
    expect(await screen.findByText('Todo task')).toBeInTheDocument()
    expect(screen.getByText('СПИСКИ ЗАДАЧ')).toBeInTheDocument()
    await waitFor(() => {
      expect(container.querySelectorAll('.practice-board__board-chip').length).toBe(2)
    })
    expect(mockedFetchPracticeBoardItems).toHaveBeenCalledWith('1')
  })

  it('uses first board when default is not marked', async () => {
    mockedFetchPracticeBoards.mockResolvedValue([
      { id: 11, title: 'Перша дошка', is_default: false },
      { id: 22, title: 'Друга дошка', is_default: false },
    ] as any)
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())

    renderPracticeBoard()
    await screen.findByText('Todo task')

    expect(mockedFetchPracticeBoardItems).toHaveBeenCalledWith('11')
  })

  it('shows empty-board bootstrap state and no item create form when boards are missing', async () => {
    mockedFetchPracticeBoards.mockResolvedValue([])
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())

    renderPracticeBoard()

    expect(await screen.findByText('Поки що немає списків')).toBeInTheDocument()
    expect(mockedFetchPracticeBoardItems).not.toHaveBeenCalled()
    expect(
      screen.getByText('Створіть перший список, щоб додавати задачі та організовувати роботу.')
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2, name: 'Нова задача' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Створити список' }).length).toBeGreaterThan(0)

    await fireEvent.click(screen.getAllByRole('button', { name: 'Створити список' })[0]!)
    expect(screen.getByLabelText('Назва списку')).toBeInTheDocument()
  })

  it('switches board and refetches board-scoped items', async () => {
    mockedFetchPracticeBoards.mockResolvedValue(buildBoards() as any)
    mockedFetchPracticeBoardItems
      .mockResolvedValueOnce(buildColumns())
      .mockResolvedValueOnce({
        todo: [],
        in_progress: [{ ...buildColumns().todo[0], id: 2, status: 'in_progress', title: 'In Progress Task' }],
        done: [],
      } as any)

    renderPracticeBoard()
    expect(await screen.findByText('Todo task')).toBeInTheDocument()

    await fireEvent.click(screen.getByRole('button', { name: 'Дошка follow-up' }))
    await waitFor(() => expect(mockedFetchPracticeBoardItems).toHaveBeenLastCalledWith('2'))
    expect(await screen.findByText('In Progress Task')).toBeInTheDocument()
  })

  it('includes board_id when creating item', async () => {
    mockedFetchPracticeBoards.mockResolvedValue(buildBoards() as any)
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())
    mockedCreatePracticeBoardItem.mockResolvedValue({ id: 5 } as any)

    renderPracticeBoard()
    expect(await screen.findByText('Todo task')).toBeInTheDocument()

    await fireEvent.click(screen.getByRole('button', { name: 'Створити задачу' }))
    await fireEvent.update(screen.getByLabelText('Заголовок'), 'Нова задача')
    await fireEvent.click(screen.getByRole('button', { name: 'Зберегти' }))

    await waitFor(() => {
      expect(mockedCreatePracticeBoardItem).toHaveBeenCalledWith(
        expect.objectContaining({
          board_id: '1',
          title: 'Нова задача',
        })
      )
    })
  })

  it('creates board and switches to it', async () => {
    mockedFetchPracticeBoards
      .mockResolvedValueOnce([{ id: 1, title: 'Основна дошка', is_default: true }] as any)
      .mockResolvedValueOnce([
        { id: 1, title: 'Основна дошка', is_default: true },
        { id: 8, title: 'Тиждень', is_default: false },
      ] as any)
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())
    mockedCreatePracticeBoard.mockResolvedValue({ id: 8, title: 'Тиждень', is_default: false } as any)

    renderPracticeBoard()
    await screen.findByText('Todo task')

    await fireEvent.click(screen.getByRole('button', { name: 'Створити список' }))
    await fireEvent.update(screen.getByLabelText('Назва списку'), 'Тиждень')
    await fireEvent.click(screen.getAllByRole('button', { name: 'Зберегти' })[0]!)

    await waitFor(() => {
      expect(mockedCreatePracticeBoard).toHaveBeenCalledWith({ title: 'Тиждень' })
      expect(mockedFetchPracticeBoardItems).toHaveBeenLastCalledWith('8')
      expect(mockedFetchCapabilities).toHaveBeenCalledTimes(2)
    })
  })

  it('renames current board', async () => {
    mockedFetchPracticeBoards.mockResolvedValue(buildBoards() as any)
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())
    mockedUpdatePracticeBoard.mockResolvedValue({ id: 1, title: 'Оновлена', is_default: true } as any)

    renderPracticeBoard()
    await screen.findByText('Todo task')

    await fireEvent.click(screen.getByRole('button', { name: 'Редагувати назву' }))
    await fireEvent.update(screen.getByLabelText('Нова назва списку'), 'Оновлена')
    await fireEvent.click(screen.getAllByRole('button', { name: 'Зберегти' })[0]!)

    await waitFor(() => expect(mockedUpdatePracticeBoard).toHaveBeenCalledWith('1', { title: 'Оновлена' }))
  })

  it('handles BOARD_LIMIT_REACHED for create board', async () => {
    mockedFetchPracticeBoards.mockResolvedValue([{ id: 1, title: 'Основна дошка', is_default: true }] as any)
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())
    mockedCreatePracticeBoard.mockRejectedValue({
      response: { status: 409, data: { code: 'BOARD_LIMIT_REACHED' } },
    })

    renderPracticeBoard()
    await screen.findByText('Todo task')

    await fireEvent.click(screen.getByRole('button', { name: 'Створити список' }))
    await fireEvent.update(screen.getByLabelText('Назва списку'), 'Нова дошка')
    await fireEvent.click(screen.getAllByRole('button', { name: 'Зберегти' })[0]!)

    expect(await screen.findByText('Ліміт списків для вашого тарифу вичерпано.')).toBeInTheDocument()
  })

  it('renders simple single-board UX without switcher chips', async () => {
    mockedFetchPracticeBoards.mockResolvedValue([{ id: 1, title: 'Єдина дошка', is_default: true }] as any)
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())

    const { container } = renderPracticeBoard()
    await screen.findByText('Todo task')

    expect(container.querySelectorAll('.practice-board__board-chip').length).toBe(0)
    expect(container.querySelector('.practice-board__boards .panel__title')?.textContent).toContain('Єдина дошка')
  })

  it('localizes legacy Board title in UI', async () => {
    mockedFetchPracticeBoards.mockResolvedValue([{ id: 1, title: 'Board', is_default: true }] as any)
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())

    const { container } = renderPracticeBoard()
    await screen.findByText('Todo task')

    expect(container.querySelector('.practice-board__boards .panel__title')?.textContent).toContain('Основний список')
    expect(container.querySelector('.practice-board__boards .panel__title')?.textContent).not.toContain('Робоча дошка')
  })

  it('prefills new board form with Ukrainian default title', async () => {
    mockedFetchPracticeBoards.mockResolvedValue(buildBoards() as any)
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())

    renderPracticeBoard()
    await screen.findByText('Todo task')

    await fireEvent.click(screen.getByRole('button', { name: 'Створити список' }))
    const input = screen.getByLabelText('Назва списку') as HTMLInputElement
    expect(input.value).toBe('Новий список')
  })

  it('renders human task context without internal client or session ids', async () => {
    mockedFetchPracticeBoards.mockResolvedValue(buildBoards() as any)
    mockedFetchPracticeBoardItems.mockResolvedValue({
      todo: [
        {
          ...buildColumns().todo[0],
          id: 10,
          title: 'Session fallback task',
          related_client_id: 41,
          related_session_id: 77,
          source_type: 'session',
        },
        {
          ...buildColumns().todo[0],
          id: 11,
          title: 'Named client task',
          related_client_id: 42,
          related_session_id: 78,
          related_client_display_name: 'Олена Коваль',
          related_session_starts_at: '2026-06-01T09:00:00Z',
        },
      ],
      in_progress: [],
      done: [],
    } as any)

    renderPracticeBoard()
    await screen.findByText('Session fallback task')

    expect(screen.getByText('Задача з сесії')).toBeInTheDocument()
    expect(screen.getByText(/Клієнт: Олена Коваль/)).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/Клієнт\s#/)
    expect(document.body).not.toHaveTextContent(/Сесія\s#/)
  })

  it('keeps move, edit, and archive behavior', async () => {
    mockedFetchPracticeBoards.mockResolvedValue(buildBoards() as any)
    mockedFetchPracticeBoardItems.mockResolvedValue(buildColumns())
    mockedMovePracticeBoardItem.mockResolvedValue({} as any)
    mockedUpdatePracticeBoardItem.mockResolvedValue({} as any)
    mockedArchivePracticeBoardItem.mockResolvedValue({} as any)

    const { container } = renderPracticeBoard()
    await screen.findByText('Todo task')

    await fireEvent.click(screen.getByRole('button', { name: 'Взяти в роботу' }))
    await waitFor(() => expect(mockedMovePracticeBoardItem).toHaveBeenCalledWith(1, { status: 'in_progress' }))

    await fireEvent.click(screen.getByRole('button', { name: 'Редагувати' }))
    await fireEvent.update(screen.getByDisplayValue('Todo task'), 'Edited todo')
    await fireEvent.click(screen.getByRole('button', { name: 'Зберегти' }))
    await waitFor(() => expect(mockedUpdatePracticeBoardItem).toHaveBeenCalledWith(1, expect.any(Object)))

    const removeButton = container.querySelector('.board-card__remove') as HTMLButtonElement | null
    expect(removeButton).toBeTruthy()
    await fireEvent.click(removeButton as HTMLButtonElement)
    const confirmDeleteButton = container.querySelector('.board-card__confirm .btn.btn--sm') as HTMLButtonElement | null
    expect(confirmDeleteButton).toBeTruthy()
    await fireEvent.click(confirmDeleteButton as HTMLButtonElement)
    await waitFor(() => expect(mockedArchivePracticeBoardItem).toHaveBeenCalledWith(1))
  })
})

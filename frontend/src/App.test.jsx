import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "./App";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("displays the contact form when no records exist", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [],
    }),
  );

  render(<App />);

  expect(
    screen.getByRole("heading", { name: "Add a contact" }),
  ).toBeInTheDocument();

  expect(await screen.findByText("No contacts yet")).toBeInTheDocument();
});

it("displays contacts returned by the API", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 1,
          name: "John Doe",
          email: "john@example.com",
          phone: "1234567890",
          address: "New York",
        },
      ],
    }),
  );

  render(<App />);

  expect(await screen.findByText("John Doe")).toBeInTheDocument();

  expect(screen.getByText("john@example.com")).toBeInTheDocument();

  expect(screen.getByText("1234567890")).toBeInTheDocument();
});


it("creates a new contact successfully", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [],
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({ id: 1 }),
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [
        {
          id: 1,
          name: "John Doe",
          email: "john@example.com",
          phone: "1234567890",
          address: "New York",
        },
      ],
    });

  vi.stubGlobal("fetch", fetchMock);

  render(<App />);

  // Wait for initial API load
  await screen.findByText("No contacts yet");

  fireEvent.change(screen.getByLabelText("Full name"), {
    target: { value: "John Doe" },
  });
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "john@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "1234567890" },
  });
  fireEvent.change(screen.getByLabelText("Address"), {
    target: { value: "New York" },
  });

  fireEvent.click(screen.getByRole("button", { name: /Add contact/i }));

  expect(await screen.findByText("John Doe")).toBeInTheDocument();

  expect(fetchMock).toHaveBeenCalledWith(
    "/api/records",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        name: "John Doe",
        email: "john@example.com",
        phone: "1234567890",
        address: "New York",
      }),
    }),
  );
});

it("updates an existing contact successfully", async () => {
  const contact = {
    id: 1,
    name: "John Doe",
    email: "john@example.com",
    phone: "1234567890",
    address: "New York",
  };

  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [contact],
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ ...contact, name: "John Smith" }),
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [{ ...contact, name: "John Smith" }],
    });

  vi.stubGlobal("fetch", fetchMock);

  // jsdom does not implement scrollIntoView
  Element.prototype.scrollIntoView = vi.fn();

  render(<App />);

  await screen.findByText("John Doe");

  fireEvent.click(screen.getByRole("button", { name: "Edit John Doe" }));

  expect(
    screen.getByRole("heading", { name: "Edit contact" }),
  ).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("Full name"), {
    target: { value: "John Smith" },
  });

  fireEvent.click(screen.getByRole("button", { name: /Save changes/i }));

  expect(await screen.findByText("John Smith")).toBeInTheDocument();

  expect(fetchMock).toHaveBeenCalledWith(
    "/api/records/1",
    expect.objectContaining({
      method: "PUT",
      body: JSON.stringify({ ...contact, name: "John Smith", id: undefined }),
    }),
  );
});

it("deletes an existing contact successfully", async () => {
  const contact = {
    id: 1,
    name: "John Doe",
    email: "john@example.com",
    phone: "1234567890",
    address: "New York",
  };

  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [contact],
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 204,
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [],
    });

  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(window, "confirm").mockReturnValue(true);

  try {
    render(<App />);

    await screen.findByText("John Doe");

    fireEvent.click(screen.getByRole("button", { name: "Delete John Doe" }));

    expect(await screen.findByText("No contacts yet")).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/records/1",
      expect.objectContaining({
        method: "DELETE",
      }),
    );
  } finally {
    vi.restoreAllMocks();
  }
});

"use client"
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Button } from "../ui/button";
import { useSession } from "next-auth/react";
import { UserNav } from "../shared/UserNav";

const Header = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuItems = [
        { label: "Admission", href: "/dashboard/list/admission" },
        { label: "About", href: "#about" },
        { label: "Contact", href: "/" }
    ];
    const { data: session } = useSession();
    const user = session?.user;
    const toggleMenu = () => {
        setIsMenuOpen(!isMenuOpen);
    };
    const role = user?.role.toLowerCase();
    return (
        <header className="bg-gray-900 text-white py-4 shadow-md relative">
            <div className="container mx-auto px-4">
                <div className="flex justify-between items-center">
                    <div className="flex items-center">
                        <Link href="/" className="flex items-center gap-2">
                            <Image src="/logo.png" alt="logo" width={32} height={32} />
                            <span className="font-bold text-2xl">Attendance Management System</span>
                        </Link>
                    </div>

                    {/* Mobile menu button */}
                    <button
                        className="md:hidden p-2"
                        onClick={toggleMenu}
                        aria-label="Toggle menu"
                    >
                        <svg
                            className="w-6 h-6"
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            {isMenuOpen ? (
                                <path d="M6 18L18 6M6 6l12 12" />
                            ) : (
                                <path d="M4 6h16M4 12h16M4 18h16" />
                            )}
                        </svg>
                    </button>

                    {/* Desktop navigation */}
                    <nav className="hidden md:block">
                        <ul className="flex pt-1 space-x-6">
                            {menuItems.map((item) => (
                                <li className="mt-1" key={item.label}>
                                    <Link
                                        href={item.href}
                                        className="hover:text-gray-300 transition duration-200 "
                                    >
                                        {item.label}
                                    </Link>
                                </li>
                            ))}
                            <li className="px-4  border-t border-sky-800 md:border-0" >
                                {user ? (
                                    <UserNav />
                                ) : (
                                    <Link href="/auth/login">
                                        <Button

                                            size="sm"
                                                className=" text-white bg-sky-400 hover:bg-sky-500"
                                        >
                                                Sign in
                                        </Button>
                                    </Link>
                                )}
                            </li>
                        </ul>

                    </nav>
                </div>

                {/* Mobile navigation */}
                <nav
                    className={`${isMenuOpen ? "block" : "hidden"
                        } md:hidden absolute  right-0 top-full w-[50%] bg-gray-900/90 shadow-lg`}
                >
                    <ul className="px-4 py-2">
                        {menuItems.map((item) => (
                            <li key={item.label} className="py-2">
                                <Link
                                    href={item.href}
                                    className="block hover:text-gray-300 transition duration-200"
                                    onClick={() => setIsMenuOpen(false)}
                                >
                                    {item.label}
                                </Link>

                            </li>
                        ))}
                        <li className="py-2">
                            <Link
                                href={`/dashboard/${role}`}
                                className="block hover:text-gray-300 transition duration-200"
                                onClick={() => setIsMenuOpen(false)}
                            >
                                Dashboard
                            </Link>
                        </li>
                    </ul>
                    {/* Auth buttons */}
                    <div className="px-4 py-4 border-t border-sky-800 md:border-0 " >
                        {user ? (
                            <span className="flex items-center gap-4">
                                <UserNav />
                                <span className="">{user?.name}</span>
                            </span>
                        ) : (
                            <Link href="/auth/login">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="border-blue-500/30 text-blue-500 hover:text-blue-400"
                                >
                                    Sign in
                                </Button>
                            </Link>
                        )}
                    </div>
                </nav>
            </div>
        </header>
    );
};

export default Header;

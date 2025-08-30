import logo from "./logo.png";  

export default function Logo() {
  return (
    <div className="w-20 h-20 rounded-xl overflow-hidden shadow-lg flex items-center justify-center">
      <img
        src={logo}
        alt="Logo"
        className="w-full h-full object-contain"
      />
    </div>
  );
}
